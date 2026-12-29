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
import { createSession } from "./sessions";
import { createTestDatabase, type TestDatabase } from "./testing/d1";

const IDS = { teles: 1, mona: 2, hubot: 3 };

type Person = keyof typeof IDS;
type News = {
  id: string;
  message: string;
  person: { username: string };
  repo: unknown;
};
type Answer = { news: News[]; mine: News | null; nextAt: string | null };

const REPO = {
  id: 7,
  name: "tiny-flags",
  full_name: "teles/tiny-flags",
  html_url: "https://github.com/teles/tiny-flags",
  homepage: "http://teles.dev.br/tiny-flags",
  description: null,
  language: "CSS",
  stargazers_count: 0,
  forks_count: 0,
  fork: false,
  updated_at: "2026-12-28T12:42:31Z",
};

let database: TestDatabase;
let sessions: Record<Person, string>;
let gitHubIsUp: boolean;

beforeAll(async () => {
  database = await createTestDatabase();
});

afterAll(async () => {
  await database.dispose();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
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
  vi.spyOn(console, "error").mockImplementation(() => {});
  gitHubIsUp = true;
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      gitHubIsUp ? Response.json([REPO]) : new Response("", { status: 500 }),
    ),
  );
  await database.reset();
  sessions = {
    teles: await signIn("teles"),
    mona: await signIn("mona"),
    hubot: await signIn("hubot"),
  };
  await call("teles", "POST", "/api/profiles/mona/friendship");
  await call("mona", "POST", "/api/profiles/teles/friendship");
});

function call(who: Person | null, method: string, path: string, body?: unknown) {
  const env: WorkerBindings = {
    DB: database.db,
    FRONTEND_URL: "https://gitkut.com",
    MODERATOR_GITHUB_IDS: String(IDS.hubot),
  };

  return createApp(configFromRecord(env), { repoCache: null }).request(
    `https://api.gitkut.com${path}`,
    {
      method,
      headers: {
        origin: "https://gitkut.com",
        "content-type": "application/json",
        ...(who ? { cookie: `gitkut_session=${sessions[who]}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
    env,
  );
}

const tell = (who: Person | null, message: unknown = "It is out!", repoId = REPO.id) =>
  call(who, "POST", "/api/news", { repoId, message });

const read = async (who: Person): Promise<Answer> =>
  (await call(who, "GET", "/api/news")).json();

it("reaches friends and nobody else", async () => {
  expect((await tell("teles")).status).toBe(201);

  expect((await read("mona")).news).toMatchObject([
    {
      message: "It is out!",
      person: { username: "teles", slug: "teles" },
      repo: {
        name: "tiny-flags",
        url: REPO.html_url,
        siteUrl: "https://teles.dev.br/tiny-flags",
      },
    },
  ]);
  expect(await read("hubot")).toEqual({ news: [], mine: null, nextAt: null });
  expect((await call(null, "GET", "/api/news")).status).toBe(401);
  expect((await tell(null)).status).toBe(401);

  const own = await read("teles");

  expect(own.news).toEqual([]);
  expect(own.mine).toMatchObject({ message: "It is out!" });
  expect(own.nextAt).not.toBeNull();
});

it("goes out of sight with the friendship", async () => {
  await tell("teles");
  await call("mona", "DELETE", "/api/profiles/teles/friendship");

  expect((await read("mona")).news).toEqual([]);
});

it("takes one a week, in place of the last", async () => {
  await tell("teles", "First");
  expect((await tell("teles", "Second")).status).toBe(429);
  expect((await read("mona")).news).toMatchObject([{ message: "First" }]);

  await database.db
    .prepare("UPDATE news SET created_at = '2020-01-01T00:00:00.000Z'")
    .run();
  expect((await read("teles")).nextAt).toBeNull();
  expect((await tell("teles", "Second")).status).toBe(201);
  expect((await read("mona")).news).toMatchObject([{ message: "Second" }]);
});

it("can be deleted by who told it, which makes room for another", async () => {
  await tell("teles", "Tpyo");
  await call("mona", "DELETE", "/api/news");
  expect((await read("mona")).news).toHaveLength(1);

  expect((await call("teles", "DELETE", "/api/news")).status).toBe(200);
  expect((await read("mona")).news).toEqual([]);
  expect((await tell("teles", "Typo")).status).toBe(201);
});

it("refuses bad texts and repositories that are not theirs", async () => {
  for (const message of ["", "  ", 7, "a".repeat(201)]) {
    expect((await tell("teles", message)).status).toBe(400);
  }

  expect((await tell("teles", "Look", 8)).status).toBe(400);

  gitHubIsUp = false;
  expect((await tell("teles")).status).toBe(503);
  expect((await read("teles")).mine).toBeNull();
});

it("goes in the file someone takes along, and away with the account", async () => {
  await tell("teles");

  const file = await (await call("teles", "GET", "/api/account/export")).json();

  expect(file).toMatchObject({ news: [{ message: "It is out!" }] });

  await call("teles", "DELETE", "/api/account", { confirm: "teles" });
  expect((await read("mona")).news).toEqual([]);
  expect(
    await database.db.prepare("SELECT COUNT(*) AS total FROM news").first("total"),
  ).toBe(0);
});

describe("reports", () => {
  const report = (who: Person, id: string, reason: unknown = "spam") =>
    call(who, "POST", `/api/news/${id}/report`, { reason });
  const reported = async () =>
    (
      (await (await call("hubot", "GET", "/api/moderation/reports")).json()) as {
        news: { newsId: string; message: string; deleted: boolean }[];
      }
    ).news;
  const decide = (who: Person, id: string, action: string) =>
    call(who, "POST", `/api/moderation/news/${id}`, { action });

  let id: string;

  beforeEach(async () => {
    await tell("teles", "Buy now");
    id = (await read("mona")).news[0]!.id;
  });

  it("hides it from whoever reports, and shows the moderator where it leads", async () => {
    expect((await report("mona", id)).status).toBe(201);
    expect((await report("mona", id)).status).toBe(201);
    expect((await read("mona")).news).toEqual([]);
    expect((await read("teles")).mine).toMatchObject({ message: "Buy now" });

    const [open, ...others] = await reported();

    expect(others).toEqual([]);
    expect(open).toMatchObject({ newsId: id, reports: 1, deleted: false });
    expect(open?.message).toContain("Buy now");
    expect(open?.message).toContain("https://teles.dev.br/tiny-flags");
  });

  it("is only for friends, and not about oneself", async () => {
    expect((await report("hubot", id)).status).toBe(404);
    expect((await report("teles", id)).status).toBe(400);
    expect((await report("mona", id, "nope")).status).toBe(400);
    expect((await report("mona", "missing")).status).toBe(404);
    expect(await reported()).toEqual([]);
  });

  it("lets only a moderator remove it, and erases the copy", async () => {
    expect((await decide("hubot", id, "remove")).status).toBe(404);
    await report("mona", id);
    expect((await decide("mona", id, "remove")).status).toBe(404);
    expect((await decide("hubot", id, "remove")).status).toBe(200);
    expect((await read("teles")).mine).toBeNull();
    expect(await reported()).toEqual([]);
    expect(
      await database.db.prepare("SELECT message FROM news_reports").first("message"),
    ).toBe("");
  });

  it("can be kept, and stays hidden from whoever reported it", async () => {
    await report("mona", id);
    await decide("hubot", id, "keep");

    expect((await read("teles")).mine).toMatchObject({ id });
    expect((await read("mona")).news).toEqual([]);
  });

  it("outlives the news, and says nothing about what is told next", async () => {
    await report("mona", id);
    await call("teles", "DELETE", "/api/news");
    await tell("teles", "Something nice");

    expect(await reported()).toMatchObject([{ newsId: id, deleted: true }]);
    expect((await read("mona")).news).toMatchObject([{ message: "Something nice" }]);

    await decide("hubot", id, "remove");
    expect((await read("teles")).mine).toMatchObject({ message: "Something nice" });
  });
});

describe("on someone's page", () => {
  const onPage = async (who: Person | null) =>
    (
      (await (await call(who, "GET", "/api/profiles/teles/news")).json()) as {
        news: News | null;
      }
    ).news;

  it("shows to them and their friends, and tells nobody else it exists", async () => {
    expect(await onPage("mona")).toBeNull();
    await tell("teles");

    expect(await onPage("teles")).toMatchObject({ message: "It is out!" });
    expect(await onPage("mona")).toMatchObject({ message: "It is out!" });
    expect(await onPage("hubot")).toBeNull();
    expect(await onPage(null)).toBeNull();
  });

  it("goes with the friendship, and hides from whoever reported it", async () => {
    await tell("teles");
    const { id } = (await onPage("mona"))!;
    await call("mona", "POST", `/api/news/${id}/report`, { reason: "spam" });
    expect(await onPage("mona")).toBeNull();
    expect(await onPage("teles")).not.toBeNull();

    await database.db.prepare("DELETE FROM news_reports").run();
    expect(await onPage("mona")).not.toBeNull();
    await call("mona", "DELETE", "/api/profiles/teles/friendship");
    expect(await onPage("mona")).toBeNull();
  });
});

describe("editing", () => {
  const edit = (who: Person | null, id: string, message: unknown) =>
    call(who, "POST", `/api/news/${id}`, { message });

  it("changes the text, and neither the date nor the wait for another", async () => {
    await tell("teles", "Tpyo");
    const before = await read("teles");

    expect((await edit("teles", before.mine!.id, "Typo")).status).toBe(200);
    expect(await read("teles")).toEqual({
      ...before,
      mine: { ...before.mine, message: "Typo" },
    });
    expect((await read("mona")).news).toMatchObject([{ message: "Typo" }]);
    expect((await tell("teles", "Another")).status).toBe(429);
  });

  it("is only for who told it, with a text that fits", async () => {
    await tell("teles", "Mine");
    const { id } = (await read("teles")).mine!;

    expect((await edit(null, id, "Yours")).status).toBe(401);
    expect((await edit("mona", id, "Yours")).status).toBe(404);
    expect((await edit("teles", id, " ")).status).toBe(400);
    expect((await edit("teles", id, "a".repeat(201))).status).toBe(400);
    expect((await read("teles")).mine).toMatchObject({ message: "Mine" });
  });

  it("does not hide what was reported, from the moderator or its reporter", async () => {
    await tell("teles", "Awful");
    const { id } = (await read("teles")).mine!;
    await call("hubot", "POST", "/api/profiles/teles/friendship");
    await call("teles", "POST", "/api/profiles/hubot/friendship");
    await call("mona", "POST", `/api/news/${id}/report`, { reason: "abuse" });
    await edit("teles", id, "Also awful");
    await call("hubot", "POST", `/api/news/${id}/report`, { reason: "abuse" });

    expect((await read("mona")).news).toEqual([]);

    const { news } = (await (
      await call("hubot", "GET", "/api/moderation/reports")
    ).json()) as { news: { message: string }[] };

    expect(news.map(({ message }) => message.split("\n")[0]).sort()).toEqual([
      "Also awful",
      "Awful",
    ]);
  });
});
