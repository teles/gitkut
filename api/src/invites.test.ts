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
import { FRIEND_REQUESTS_PER_DAY } from "./friendships";
import { OPEN_INVITES_LIMIT } from "./invites";
import { createSession } from "./sessions";
import { createTestDatabase, type TestDatabase } from "./testing/d1";

const IDS = { teles: 1, mona: 2, hubot: 3 };
// On GitHub, but not on Gitkut.
const ada = { id: 50, login: "Ada", name: "Ada L.", type: "User" };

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
  stubGitHub();
  sessions = {
    teles: await signIn("teles"),
    mona: await signIn("mona"),
    hubot: await signIn("hubot"),
  };
});

afterEach(() => {
  vi.unstubAllGlobals();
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
    GITHUB_CLIENT_ID: "client-id",
    GITHUB_CLIENT_SECRET: "client-secret",
    ...options.env,
  };

  return createApp(configFromRecord(env), {
    repoCache: null,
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

/** GitHub, where only Ada exists. `signedIn` is who finishes signing in. */
function stubGitHub(accounts: object[] = [ada], signedIn: object = ada) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string) => {
      const url = new URL(input);

      if (url.pathname === "/login/oauth/access_token") {
        return Response.json({ access_token: "token" });
      }

      if (url.pathname === "/user") {
        return Response.json({
          html_url: "https://github.com/x",
          avatar_url: "https://avatars.githubusercontent.com/u/50",
          bio: null,
          location: null,
          followers: 0,
          following: 0,
          public_repos: 0,
          created_at: "2011-05-04T19:38:47Z",
          ...signedIn,
        });
      }

      const account = accounts.find(
        (one) =>
          (one as typeof ada).login.toLowerCase() ===
          url.pathname.replace("/users/", "").toLowerCase(),
      );

      return account
        ? Response.json({
            avatar_url: "https://avatars.githubusercontent.com/u/50",
            ...account,
          })
        : new Response(null, { status: 404 });
    }),
  );
}

const invite = (who: Person | null, username: unknown) =>
  call(who, "POST", "/api/invites", { username });

async function invited(who: Person): Promise<string[]> {
  const response = await call(who, "GET", "/api/invites");

  return ((await response.json()) as { invites: { username: string }[] }).invites.map(
    ({ username }) => username,
  );
}

/** Goes through the sign-in as Ada, coming from someone's invite or not. */
async function adaSignsIn(from?: string) {
  // As a click on the invite page does: the browser says it came from our site.
  const start = await call(
    null,
    "GET",
    `/auth/github${from ? `?invite=${from}` : ""}`,
    undefined,
    { headers: { "Sec-Fetch-Site": "same-site" } },
  );
  const jar = start.headers
    .getSetCookie()
    .filter((cookie) => !cookie.includes("Max-Age=0"))
    .map((cookie) => cookie.split(";")[0] ?? "");
  const state = jar
    .find((cookie) => cookie.startsWith("gitkut_oauth_state="))
    ?.split("=")[1];
  const done = await call(
    null,
    "GET",
    `/auth/github/callback?code=code&state=${state}`,
    undefined,
    { headers: { Cookie: jar.join("; ") } },
  );
  const session = done.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith("gitkut_session="))
    ?.split(";")[0];

  return {
    location: done.headers.get("location"),
    async relation(other: Person) {
      const response = await call(
        null,
        "GET",
        `/api/profiles/${other}/friendship`,
        undefined,
        { headers: { Cookie: session ?? "" } },
      );

      return ((await response.json()) as { relation: string }).relation;
    },
  };
}

describe("inviting", () => {
  it("keeps the invite until it is cancelled", async () => {
    expect((await invite("teles", "ada")).status).toBe(201);
    expect((await invite("teles", "ADA")).status).toBe(200);
    expect(await invited("teles")).toEqual(["Ada"]);
    expect(await invited("mona")).toEqual([]);

    await call("mona", "DELETE", "/api/invites/ada");
    expect(await invited("teles")).toEqual(["Ada"]);
    await call("teles", "DELETE", "/api/invites/ada");
    expect(await invited("teles")).toEqual([]);
  });

  it("needs a session, and a person who exists", async () => {
    stubGitHub([ada, { ...ada, id: 51, login: "acme", type: "Organization" }]);

    expect((await invite(null, "ada")).status).toBe(401);
    expect((await invite("teles", "nobody")).status).toBe(404);
    expect((await invite("teles", "acme")).status).toBe(404);
    expect((await invite("teles", "Teles")).status).toBe(400);

    for (const bad of ["", "../user", "a b", "a".repeat(40), 7, null]) {
      expect((await invite("teles", bad)).status).toBe(400);
    }
  });

  it("stops asking GitHub for an account that has asked too much", async () => {
    const fetchMock = vi.mocked(fetch);

    fetchMock.mockClear();

    const response = await call(
      "teles",
      "POST",
      "/api/invites",
      { username: "ada" },
      { env: { GITHUB_LIMITER: { limit: async () => ({ success: false }) } } },
    );

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("60");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await invited("teles")).toEqual([]);
  });

  it("says when the person is already on Gitkut", async () => {
    stubGitHub([{ ...ada, id: IDS.mona, login: "mona" }]);

    const response = await invite("teles", "mona");

    expect(await response.json()).toEqual({ status: "already_here", slug: "mona" });
    expect(await invited("teles")).toEqual([]);
  });

  it("counts toward the friend requests of the day", async () => {
    const at = new Date().toISOString();

    await database.db.batch(
      Array.from({ length: FRIEND_REQUESTS_PER_DAY }, () =>
        database.db
          .prepare(
            "INSERT INTO friend_request_log (user_id, created_at) VALUES (?1, ?2)",
          )
          .bind(getGitkutUserId(IDS.teles), at),
      ),
    );

    expect((await invite("teles", "ada")).status).toBe(429);
  });

  it("has a limit of open invites", async () => {
    await database.db.batch(
      Array.from({ length: OPEN_INVITES_LIMIT }, (_, index) =>
        database.db
          .prepare("INSERT INTO invites VALUES (?1, ?2, 'x', NULL, 'x', 'x')")
          .bind(getGitkutUserId(IDS.teles), 1000 + index),
      ),
    );

    expect((await invite("teles", "ada")).status).toBe(409);
  });
});

describe("accepting an invite", () => {
  it("makes friends of the two on the first visit", async () => {
    await invite("teles", "ada");
    const visit = await adaSignsIn("teles");

    expect(visit.location).toBe("https://gitkut.com/profile/welcome?friend=teles");
    expect(await visit.relation("teles")).toBe("friends");
    expect(await invited("teles")).toEqual([]);
  });

  it("leaves the other invites as requests to answer", async () => {
    await invite("teles", "ada");
    await invite("mona", "ada");
    const visit = await adaSignsIn("teles");

    expect(await visit.relation("teles")).toBe("friends");
    expect(await visit.relation("mona")).toBe("received");
    expect(await visit.relation("hubot")).toBe("none");
  });

  it("asks when the person did not come through the link", async () => {
    await invite("teles", "ada");
    const visit = await adaSignsIn();

    expect(visit.location).toBe("https://gitkut.com/profile/welcome");
    expect(await visit.relation("teles")).toBe("received");
  });

  it("is worth nothing to someone else, or once cancelled", async () => {
    await invite("teles", "ada");
    stubGitHub([ada], { ...ada, id: 99, login: "eve" });
    const eve = await adaSignsIn("teles");

    expect(eve.location).toBe("https://gitkut.com/profile/welcome");
    expect(await eve.relation("teles")).toBe("none");
    expect(await invited("teles")).toEqual(["Ada"]);

    await call("teles", "DELETE", "/api/invites/ada");
    stubGitHub();
    expect(await (await adaSignsIn("teles")).relation("teles")).toBe("none");
  });

  it("does nothing between people where one blocked the other", async () => {
    await invite("teles", "ada");
    await database.db
      .prepare("INSERT INTO blocks VALUES (?1, ?2, 'x')")
      .bind(getGitkutUserId(IDS.teles), getGitkutUserId(ada.id))
      .run();

    expect(await (await adaSignsIn("teles")).relation("teles")).toBe("none");
  });

  it("brings someone who already has an account back to the invite", async () => {
    await adaSignsIn();
    const again = await adaSignsIn("teles");

    expect(again.location).toBe("https://gitkut.com/invite/teles");
    expect(await again.relation("teles")).toBe("none");
  });

  it("only ever leads to a page of Gitkut", async () => {
    await adaSignsIn();
    const visit = await adaSignsIn(encodeURIComponent("//evil.test/%0d%0aX: y"));

    expect(visit.location).toMatch(/^https:\/\/gitkut\.com\/invite\/[a-z0-9-]+$/);
  });
});
