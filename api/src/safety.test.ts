import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createApp } from "./app";
import { configFromRecord, type WorkerBindings } from "./config";
import { getGitkutUserId, syncGitHubUserWithD1 } from "./database";
import { REPORTS_PER_DAY } from "./reports";
import { createSession } from "./sessions";
import { createTestDatabase, type TestDatabase } from "./testing/d1";

const IDS = { teles: 1, mona: 2, hubot: 3 };

type Person = keyof typeof IDS;

let database: TestDatabase;
let sessions: Record<Person, string>;

beforeAll(async () => {
  database = await createTestDatabase();
});

afterAll(async () => {
  await database.dispose();
});

async function signIn(person: Person): Promise<string> {
  await syncGitHubUserWithD1(database.db, {
    id: IDS[person],
    login: person,
    name: person,
    avatar_url: `https://avatars.githubusercontent.com/u/${IDS[person]}`,
    html_url: `https://github.com/${person}`,
    bio: null,
    location: null,
    followers: 0,
    following: 0,
    public_repos: 0,
    created_at: "2011-05-04T19:38:47Z",
  });

  return createSession(database.db, getGitkutUserId(IDS[person]));
}

beforeEach(async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  await database.reset();
  sessions = {
    teles: await signIn("teles"),
    mona: await signIn("mona"),
    hubot: await signIn("hubot"),
  };
});

afterEach(() => {
  vi.restoreAllMocks();
});

function call(
  who: Person | null,
  method: string,
  path: string,
  body?: unknown,
  options: { env?: Partial<WorkerBindings>; headers?: Record<string, string> } = {},
) {
  const env: WorkerBindings = {
    DB: database.db,
    FRONTEND_URL: "https://gitkut.com",
    MODERATOR_GITHUB_IDS: String(IDS.teles),
    ...options.env,
  };

  return createApp(configFromRecord(env), {
    repoCache: null,
    fontMetrics: () => ({
      has: () => true,
      width: (text, size) => text.length * size * 0.5,
    }),
  }).request(
    `https://api.gitkut.com${path}`,
    {
      method,
      headers: {
        Origin: "https://gitkut.com",
        ...(who ? { Cookie: `gitkut_session=${sessions[who]}` } : {}),
        ...options.headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    env,
  );
}

async function write(who: Person, page: Person, message = "Oi!"): Promise<string> {
  const response = await call(who, "POST", `/api/profiles/${page}/scraps`, { message });
  const { scrap } = (await response.json()) as { scrap: { id: string } };

  return scrap.id;
}

async function read(who: Person | null, page: Person): Promise<string[]> {
  const response = await call(who, "GET", `/api/profiles/${page}/scraps`);
  const list = (await response.json()) as {
    scraps: { message: string }[];
    total: number;
  };

  expect(list.total).toBe(list.scraps.length);

  return list.scraps.map((scrap) => scrap.message);
}

async function relation(who: Person, other: Person): Promise<unknown> {
  const response = await call(who, "GET", `/api/profiles/${other}/friendship`);

  return ((await response.json()) as { relation: unknown }).relation;
}

const report = (who: Person, scrapId: string, reason: unknown = "abuse") =>
  call(who, "POST", `/api/scraps/${scrapId}/report`, { reason });

const reports = async () =>
  (
    (await (await call("teles", "GET", "/api/moderation/reports")).json()) as {
      reports: Record<string, unknown>[];
    }
  ).reports;

const count = async (sql: string) =>
  (await database.db.prepare(sql).first<{ total: number }>())?.total;

describe("blocking", () => {
  const block = () => call("teles", "POST", "/api/blocks/mona");

  it("stops new scraps and requests, both ways", async () => {
    await block();

    for (const path of ["scraps", "friendship"]) {
      const body = path === "scraps" ? { message: "Oi" } : undefined;
      const refused = await call("mona", "POST", `/api/profiles/teles/${path}`, body);
      const own = await call("teles", "POST", `/api/profiles/mona/${path}`, body);

      expect(refused.status).toBe(403);
      expect(await refused.json()).toMatchObject({ code: "not_allowed" });
      expect(own.status).toBe(403);
      expect(await own.json()).toMatchObject({ code: "blocked" });
    }
  });

  it("ends the friendship and is not told to the other person", async () => {
    await call("mona", "POST", "/api/profiles/teles/friendship");
    await call("teles", "POST", "/api/profiles/mona/friendship");
    expect(await relation("mona", "teles")).toBe("friends");

    await block();

    expect(await relation("teles", "mona")).toBe("blocked");
    expect(await relation("mona", "teles")).toBe("none");
  });

  it("hides their scraps from everyone but them, until unblocked", async () => {
    await write("mona", "teles", "from mona");
    await write("hubot", "teles", "from hubot");
    await block();

    expect(await read(null, "teles")).toEqual(["from hubot"]);
    expect(await read("teles", "teles")).toEqual(["from hubot"]);
    expect(await read("mona", "teles")).toHaveLength(2);
    expect(await (await call("teles", "GET", "/api/me")).json()).toMatchObject({
      newScraps: 1,
    });

    await call("teles", "DELETE", "/api/blocks/mona");

    expect(await read(null, "teles")).toHaveLength(2);
    expect((await call("mona", "POST", "/api/profiles/teles/friendship")).status).toBe(
      201,
    );
  });

  it("hides their scraps on other pages from the person who blocked", async () => {
    await write("mona", "hubot");
    await block();

    expect(await read("teles", "hubot")).toEqual([]);
    expect(await read(null, "hubot")).toHaveLength(1);
  });

  it("lists only the viewer's own blocks", async () => {
    await call("teles", "POST", "/api/blocks/MONA");
    await block();

    const list = async (who: Person) =>
      (
        (await (await call(who, "GET", "/api/blocks")).json()) as {
          blocked: { username: string }[];
        }
      ).blocked.map((person) => person.username);

    expect(await list("teles")).toEqual(["mona"]);
    expect(await list("mona")).toEqual([]);
  });

  it("refuses oneself, strangers and signed-out visitors", async () => {
    expect((await call("teles", "POST", "/api/blocks/teles")).status).toBe(400);
    expect((await call("teles", "POST", "/api/blocks/nobody")).status).toBe(404);
    expect((await call(null, "POST", "/api/blocks/mona")).status).toBe(401);
  });
});

describe("the scraps on a README", () => {
  beforeEach(() => {
    // The avatars of the card come from GitHub.
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 404 })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const show = (who: Person | null, id: string, method = "POST") =>
    call(who, method, `/api/scraps/${id}/readme`);
  const card = async () =>
    (await call(null, "GET", "/api/profiles/teles/badge-scraps.svg?lang=en")).text();

  it("show nothing until the owner of the page chooses", async () => {
    const id = await write("mona", "teles", "Best reviews ever");

    expect(await card()).toContain("Leave the first one");
    expect((await show("mona", id)).status).toBe(404);
    expect((await show("hubot", id)).status).toBe(404);
    expect((await show(null, id)).status).toBe(401);
    expect(await card()).not.toContain("Best reviews");

    expect((await show("teles", id)).status).toBe(200);
    expect(await card()).toContain("“Best reviews ever”");

    expect((await show("teles", id, "DELETE")).status).toBe(200);
    expect(await card()).not.toContain("Best reviews");
  });

  it("cannot be the owner's own", async () => {
    expect((await show("teles", await write("teles", "teles"))).status).toBe(404);
  });

  it("are three at most", async () => {
    const ids: string[] = [];

    for (const text of ["one", "two", "three", "four"]) {
      ids.push(await write(text === "four" ? "hubot" : "mona", "teles", text));
    }

    for (const id of ids.slice(0, 3)) {
      expect((await show("teles", id)).status).toBe(200);
    }

    const full = await show("teles", ids[3] ?? "");

    expect(full.status).toBe(409);
    expect(await full.json()).toMatchObject({ code: "readme_full" });
    // Choosing one again is not a fourth.
    expect((await show("teles", ids[0] ?? "")).status).toBe(200);

    // A deleted one leaves its place free.
    await call("mona", "DELETE", `/api/scraps/${ids[0]}`);
    expect((await show("teles", ids[3] ?? "")).status).toBe(200);
  });

  it.each<[string, (id: string) => unknown]>([
    ["the author deletes it", (id) => call("mona", "DELETE", `/api/scraps/${id}`)],
    [
      "the author deletes their account",
      () => call("mona", "DELETE", "/api/account", { confirm: "mona" }),
    ],
    ["the owner blocks the author", () => call("teles", "POST", "/api/blocks/mona")],
    ["the owner reports it", (id) => report("teles", id)],
  ])("go away when %s", async (_when, act) => {
    const id = await write("mona", "teles", "Best reviews ever");

    await show("teles", id);
    await act(id);

    expect(await card()).not.toContain("Best reviews");
  });

  it("do not come back by themselves after unblocking", async () => {
    await show("teles", await write("mona", "teles", "Best reviews ever"));
    await call("teles", "POST", "/api/blocks/mona");
    await call("teles", "DELETE", "/api/blocks/mona");

    expect(await card()).not.toContain("Best reviews");
  });
});

describe("reporting", () => {
  it("hides the scrap from the person who reported it only", async () => {
    const id = await write("mona", "hubot");

    expect((await report("teles", id)).status).toBe(201);
    expect((await report("teles", id)).status).toBe(201);
    expect(await read("teles", "hubot")).toEqual([]);
    expect(await read(null, "hubot")).toHaveLength(1);
    expect(await reports()).toMatchObject([{ scrapId: id, reports: 1 }]);
  });

  it("removes it for everyone when the owner of the page reports it", async () => {
    const id = await write("mona", "hubot", "something nasty");

    await report("hubot", id);

    expect(await read(null, "hubot")).toEqual([]);
    expect(await reports()).toMatchObject([
      { message: "something nasty", deleted: true, authorUsername: "mona" },
    ]);
  });

  it("does not say who reported", async () => {
    await report("hubot", await write("mona", "teles"), "spam");

    expect(JSON.stringify(await reports())).not.toContain("hubot");
  });

  it("refuses bad reasons, own scraps and scraps that do not exist", async () => {
    const id = await write("mona", "hubot");

    expect((await report("teles", id, "because")).status).toBe(400);
    expect((await report("mona", id)).status).toBe(400);
    expect((await report("teles", "nope")).status).toBe(404);
  });

  it("has a daily limit", async () => {
    const id = await write("mona", "hubot");

    await database.db.batch(
      Array.from({ length: REPORTS_PER_DAY }, (_, index) => [
        database.db
          .prepare(
            "INSERT INTO scraps (id, profile_user_id, author_name, message) VALUES (?1, 'github:3', 'x', 'x')",
          )
          .bind(`old-${index}`),
        database.db
          .prepare(
            "INSERT INTO scrap_reports (id, scrap_id, reporter_user_id, reason, message, created_at) VALUES (?1, ?1, 'github:1', 'spam', 'x', ?2)",
          )
          .bind(`old-${index}`, new Date().toISOString()),
      ]).flat(),
    );

    expect((await report("teles", id)).status).toBe(429);
  });
});

describe("moderation", () => {
  it("looks like it does not exist to anyone else", async () => {
    const id = await write("mona", "hubot");

    await report("teles", id);

    expect((await call("mona", "GET", "/api/moderation/reports")).status).toBe(404);
    expect(
      (await call("mona", "POST", `/api/moderation/scraps/${id}`, { action: "keep" }))
        .status,
    ).toBe(404);
    expect((await call(null, "GET", "/api/moderation/reports")).status).toBe(401);
    expect(await reports()).toHaveLength(1);
  });

  it("has no moderators unless they are named", async () => {
    for (const ids of [undefined, "", "teles", "0"]) {
      const response = await call(
        "teles",
        "GET",
        "/api/moderation/reports",
        undefined,
        { env: { MODERATOR_GITHUB_IDS: ids } },
      );

      expect(response.status).toBe(404);
    }
  });

  it.each([
    ["remove", 0],
    ["keep", 1],
  ])("can %s a reported scrap", async (action, left) => {
    const id = await write("mona", "hubot");

    await report("teles", id);

    const answer = () =>
      call("teles", "POST", `/api/moderation/scraps/${id}`, { action });

    expect((await answer()).status).toBe(200);
    expect(await read(null, "hubot")).toHaveLength(left);
    expect(await reports()).toEqual([]);
    expect((await answer()).status).toBe(404);
  });

  it.each(["remove", "keep"])(
    "erases the copy of the text once the report is closed (%s)",
    async (action) => {
      const id = await write("mona", "hubot", "Texto denunciado");

      await report("teles", id);
      expect(
        await count(
          "SELECT COUNT(*) AS total FROM scrap_reports WHERE message = 'Texto denunciado'",
        ),
      ).toBe(1);

      await call("teles", "POST", `/api/moderation/scraps/${id}`, { action });

      expect(
        await count("SELECT COUNT(*) AS total FROM scrap_reports WHERE message = ''"),
      ).toBe(1);

      const file = await (await call("teles", "GET", "/api/account/export")).text();

      expect(file).not.toContain("Texto denunciado");
      expect(JSON.parse(file)).toMatchObject({ reportsMade: [{ reason: "abuse" }] });
    },
  );

  it("cannot remove a scrap nobody reported", async () => {
    const id = await write("mona", "hubot");

    await call("teles", "POST", `/api/moderation/scraps/${id}`, { action: "remove" });

    // The answer is a 404, and it has to be true.
    expect(await read(null, "hubot")).toHaveLength(1);
  });
});

describe("deleting a scrap", () => {
  it("erases its text", async () => {
    const id = await write("mona", "teles", "regret");

    await call("mona", "DELETE", `/api/scraps/${id}`);

    expect(
      await count("SELECT COUNT(*) AS total FROM scraps WHERE message = 'regret'"),
    ).toBe(0);
  });
});

describe("deleting an account", () => {
  const remove = (confirm: unknown, who: Person | null = "mona") =>
    call(who, "DELETE", "/api/account", { confirm });

  it("needs the person's own username", async () => {
    expect((await remove("teles")).status).toBe(400);
    expect((await remove(undefined)).status).toBe(400);
    expect((await remove("mona", null)).status).toBe(401);
    expect((await call("mona", "GET", "/api/me")).status).toBe(200);
  });

  it("takes everything about them along, and nothing about anyone else", async () => {
    await write("mona", "teles", "by mona");
    await write("teles", "mona", "on mona's page");
    await write("hubot", "teles", "unrelated");
    await call("mona", "POST", "/api/profiles/teles/friendship");
    await call("mona", "POST", "/api/blocks/hubot");
    await report("mona", await write("hubot", "teles", "reported by mona"));
    await report("hubot", await write("mona", "teles", "reported mona"));

    const response = await remove(" Mona ");

    expect(response.status).toBe(200);
    expect(response.headers.getSetCookie().join()).toContain("gitkut_session=;");
    expect((await call("mona", "GET", "/api/me")).status).toBe(401);
    expect((await call(null, "GET", "/api/profiles/mona")).status).toBe(404);
    expect(await read(null, "teles")).toEqual(
      expect.arrayContaining(["unrelated", "reported by mona"]),
    );
    expect(await read(null, "teles")).toHaveLength(2);

    // No table may keep the id, whatever its columns are called.
    const { results: tables } = await database.db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE '\\_%' ESCAPE '\\' AND name NOT LIKE 'sqlite%'",
      )
      .all<{ name: string }>();

    expect(tables.length).toBeGreaterThan(8);

    for (const { name } of tables) {
      const { results } = await database.db.prepare(`SELECT * FROM ${name}`).all();

      expect(JSON.stringify(results), name).not.toMatch(/github:2"|"mona"/);
    }
  });

  it("is not a way around a block", async () => {
    await call("teles", "POST", "/api/blocks/mona");
    await remove("mona");
    sessions.mona = await signIn("mona");

    expect(
      (await call("mona", "POST", "/api/profiles/teles/scraps", { message: "Oi" }))
        .status,
    ).toBe(403);
  });
});

describe("the limit per address", () => {
  const limited = { WRITE_LIMITER: { limit: async () => ({ success: false }) } };
  const headers = { "cf-connecting-ip": "203.0.113.1" };
  const attempt = (method: string, path: string) =>
    call("teles", method, path, undefined, { env: limited, headers });

  it("holds writes and sign-ins, not reads", async () => {
    expect((await attempt("POST", "/api/blocks/mona")).status).toBe(429);
    expect((await attempt("GET", "/auth/github/callback")).status).toBe(429);
    expect((await attempt("GET", "/api/me")).status).toBe(200);
  });
});

describe("the logs", () => {
  it("name the route that was refused, never the person in its address", async () => {
    await call("teles", "POST", "/api/blocks/mona", undefined, {
      headers: { Origin: "https://evil.example" },
    });

    expect(vi.mocked(console.warn)).toHaveBeenCalledWith(
      JSON.stringify({ event: "origin_refused", route: "/api/blocks/:username" }),
    );
  });
});

describe("GET /api/account/export", () => {
  it("has what the person did and not what others did in silence", async () => {
    await write("mona", "teles", "Escrito por mona");
    await write("teles", "mona", "Recebido por mona");
    await write("teles", "hubot", "Assunto de outras pessoas");
    await call("mona", "POST", "/api/profiles/teles/friendship");
    await database.db.prepare("UPDATE friendships SET status = 'ignored'").run();
    await call("mona", "POST", "/api/blocks/hubot");
    await call("teles", "POST", "/api/blocks/mona");
    await database.db
      .prepare(
        "INSERT OR IGNORE INTO friendships VALUES ('github:1', 'github:2', 'github:2', 'ignored', '2026-01-01', NULL)",
      )
      .run();

    const response = await call("mona", "GET", "/api/account/export");
    const text = await response.text();
    const data = JSON.parse(text) as Record<string, unknown>;

    expect(data).toMatchObject({
      github: { username: "mona" },
      scrapsWritten: [{ to: "teles", message: "Escrito por mona" }],
      scrapsReceived: [{ from: "teles", message: "Recebido por mona" }],
      friendships: [{ username: "teles", status: "request_sent" }],
      blocked: [{ username: "hubot" }],
    });
    expect(text).not.toContain("Assunto de outras pessoas");
    expect(text).not.toContain("ignored");
    expect(text).not.toContain("id_hash");
  });

  it("has what is left of deleted scraps and of today's friend requests", async () => {
    const id = await write("mona", "teles", "Apagado depois");

    await call("mona", "DELETE", `/api/scraps/${id}`);
    await call("mona", "POST", "/api/profiles/hubot/friendship");

    const text = await (await call("mona", "GET", "/api/account/export")).text();

    expect(text).not.toContain("Apagado depois");
    expect(JSON.parse(text)).toMatchObject({
      scrapsDeleted: [{ from: "mona", to: "teles" }],
      friendRequestsToday: [{}],
      refused: [],
    });
  });

  it("tells who ignored a request that they did, and not who was ignored", async () => {
    await call("mona", "POST", "/api/profiles/teles/friendship");
    await call("teles", "DELETE", "/api/profiles/mona/friendship");

    const file = async (who: Person) =>
      (await (await call(who, "GET", "/api/account/export")).json()) as {
        refused: unknown[];
      };

    expect((await file("teles")).refused).toMatchObject([
      { kind: "friend_request", username: "mona" },
    ]);
    expect((await file("mona")).refused).toEqual([]);
  });
});

describe("replies to scraps", () => {
  type Listed = {
    id: string;
    message: string;
    replyTo: { authorName: string; message: string } | null;
    replies: { message: string }[];
  };

  async function list(who: Person | null, page: Person): Promise<Listed[]> {
    const response = await call(who, "GET", `/api/profiles/${page}/scraps`);

    return ((await response.json()) as { scraps: Listed[] }).scraps;
  }

  async function reply(who: Person, to: Person, scrapId: string, message: string) {
    const response = await call(who, "POST", `/api/profiles/${to}/scraps`, {
      message,
      replyTo: scrapId,
    });

    expect(response.status).toBe(201);

    return ((await response.json()) as { scrap: Listed }).scrap;
  }

  it("shows on both pages which scrap was answered", async () => {
    const original = await write("mona", "teles", "Tudo bem?");
    await write("mona", "teles", "Outro assunto");
    const answer = await reply("teles", "mona", original, "Tudo!");

    expect(answer.replyTo).toEqual({ authorName: "mona", message: "Tudo bem?" });
    expect(await list(null, "mona")).toMatchObject([
      { message: "Tudo!", replyTo: { message: "Tudo bem?" }, replies: [] },
    ]);

    const mine = await list(null, "teles");

    expect(mine).toHaveLength(2);
    expect(mine.find(({ id }) => id === original)?.replies).toMatchObject([
      { message: "Tudo!" },
    ]);
    expect(mine.find(({ id }) => id !== original)?.replies).toEqual([]);
  });

  it("shows on a page only what its owner answered", async () => {
    const original = await write("mona", "teles");
    await reply("hubot", "mona", original, "Eu também acho");

    expect((await list(null, "teles"))[0]?.replies).toEqual([]);
    expect((await list(null, "mona"))[0]?.replyTo?.message).toBe("Oi!");
  });

  it("answers nothing when the scrap is not by the owner of the page", async () => {
    const original = await write("hubot", "teles");

    expect((await reply("teles", "mona", original, "Oi")).replyTo).toBeNull();
    expect((await reply("teles", "mona", "nope", "Oi")).replyTo).toBeNull();
  });

  it("stops quoting a deleted scrap and stops showing a deleted reply", async () => {
    const first = await write("mona", "teles", "Um");
    const second = await write("mona", "teles", "Dois");
    await reply("teles", "mona", first, "Resposta um");
    const { id } = await reply("teles", "mona", second, "Resposta dois");

    await call("mona", "DELETE", `/api/scraps/${first}`);
    await call("mona", "DELETE", `/api/scraps/${id}`);

    expect(await list(null, "mona")).toMatchObject([
      { message: "Resposta um", replyTo: null },
    ]);
    expect(await list(null, "teles")).toMatchObject([{ message: "Dois", replies: [] }]);
  });

  it("hides a reply from whoever reported it", async () => {
    const original = await write("mona", "teles");
    const { id } = await reply("teles", "mona", original, "Que chato");

    await call("hubot", "POST", `/api/scraps/${id}/report`, { reason: "abuse" });

    expect((await list("hubot", "teles"))[0]?.replies).toEqual([]);
    expect((await list(null, "teles"))[0]?.replies).toHaveLength(1);
  });

  it("outlives the account that wrote the original", async () => {
    const original = await write("mona", "teles");
    const { id } = await reply("teles", "mona", original, "Oi, mona");
    const answer = await reply("mona", "teles", id, "Tchau");

    expect(answer.replyTo?.message).toBe("Oi, mona");
    expect(
      (await call("mona", "DELETE", "/api/account", { confirm: "mona" })).status,
    ).toBe(200);
    expect(await list(null, "teles")).toEqual([]);
  });
});

describe("the README of the page", () => {
  const readme = async () =>
    (await (await call(null, "GET", "/api/profiles/teles/readme")).json()) as {
      readme: { nodes: unknown[] } | null;
    };
  const setting = async () =>
    ((await (await call("teles", "GET", "/api/me")).json()) as { showReadme: boolean })
      .showReadme;

  it("shows until its owner turns it off, and then GitHub is not asked", async () => {
    const github = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("<p>Oi</p>"));

    expect(await setting()).toBe(true);
    expect((await readme()).readme?.nodes).toEqual([{ tag: "p", children: ["Oi"] }]);

    const off = await call("teles", "POST", "/api/profile/readme", { show: false });

    expect(await off.json()).toEqual({ showReadme: false });
    expect(await setting()).toBe(false);

    github.mockClear();
    expect((await readme()).readme).toBeNull();
    expect(github).not.toHaveBeenCalled();

    await call("teles", "POST", "/api/profile/readme", { show: true });
    expect((await readme()).readme).not.toBeNull();
  });

  it("changes only for who is signed in, and only to on or off", async () => {
    expect(
      (await call(null, "POST", "/api/profile/readme", { show: false })).status,
    ).toBe(401);
    expect(
      (await call("mona", "POST", "/api/profile/readme", { show: "no" })).status,
    ).toBe(400);
    expect(
      (await call("mona", "POST", "/api/profile/readme", { show: false })).status,
    ).toBe(200);
    expect(await setting()).toBe(true);
  });
});
