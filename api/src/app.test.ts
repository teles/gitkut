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
import type { ProfileCard } from "./cardLayout";
import { FRIEND_REQUESTS_PER_DAY } from "./friendships";
import type { GitHubUser } from "./github";
import type { RepoCacheStore } from "./publicRepos";
import { SCRAP_LIMITS } from "./scraps";
import { createSession, hashSessionId } from "./sessions";
import { createTestDatabase, type TestDatabase } from "./testing/d1";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const NOW = Date.parse("2026-12-18T12:00:00.000Z");
const GITHUB_TOKEN = "gho_tokenFromGitHub";

const githubUser: GitHubUser = {
  id: 762639,
  login: "teles",
  name: "Teles",
  avatar_url: "https://avatars.githubusercontent.com/u/762639?v=4",
  html_url: "https://github.com/teles",
  bio: "Software Engineer",
  location: null,
  followers: 205,
  following: 100,
  public_repos: 123,
  created_at: "2011-05-04T19:38:47Z",
};

const githubRepo = {
  id: 1,
  name: "awesome-seo",
  full_name: "teles/awesome-seo",
  html_url: "https://github.com/teles/awesome-seo",
  description: "A curated list of SEO links.",
  language: "TypeScript",
  stargazers_count: 902,
  forks_count: 464,
  fork: false,
  updated_at: "2026-12-14T10:00:00Z",
};

const serializedRepo = {
  id: 1,
  name: "awesome-seo",
  fullName: "teles/awesome-seo",
  url: "https://github.com/teles/awesome-seo",
  description: "A curated list of SEO links.",
  language: "TypeScript",
  stars: 902,
  forks: 464,
  siteUrl: null,
  isFork: false,
  updatedAt: "2026-12-14T10:00:00Z",
};

const serializedUser = {
  id: 762639,
  username: "teles",
  name: "Teles",
  avatarUrl: "https://avatars.githubusercontent.com/u/762639?v=4",
  url: "https://github.com/teles",
  bio: "Software Engineer",
  followers: 205,
  following: 100,
  publicRepos: 123,
  githubCreatedAt: "2011-05-04T19:38:47Z",
};

// What /api/me says about someone who has no scraps and never opened their
// scrapbook.
const serializedMe = {
  ...serializedUser,
  slug: "teles",
  newScraps: 0,
  scrapsSeenAt: null,
  friendRequests: 0,
  newTestimonials: 0,
  whoCanWrite: "anyone",
  showReadme: true,
  locale: null,
  moderator: false,
};

const octocat: GitHubUser = {
  ...githubUser,
  id: 583231,
  login: "octocat",
  name: "The Octocat",
  avatar_url: "https://avatars.githubusercontent.com/u/583231?v=4",
  html_url: "https://github.com/octocat",
  bio: null,
};

const hubot: GitHubUser = {
  ...githubUser,
  id: 480938,
  login: "hubot",
  name: "Hubot",
  avatar_url: "https://avatars.githubusercontent.com/u/480938?v=4",
  html_url: "https://github.com/hubot",
  bio: null,
};

const SESSION_ROUTES = ["/api/me", "/api/repos", "/api/profile"];

type FetchInit = {
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
};
type GitHubReply = () => Response;

let database: TestDatabase;

beforeAll(async () => {
  database = await createTestDatabase();
});

afterAll(async () => {
  await database.dispose();
});

beforeEach(async () => {
  // Only the clock is faked: the database runs in another process and needs
  // real timers.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  vi.spyOn(console, "error").mockImplementation(() => {});
  await database.reset();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function createEnv(overrides: Partial<WorkerBindings> = {}): WorkerBindings {
  return {
    DB: database.db,
    GITHUB_CLIENT_ID: "client-id",
    GITHUB_CLIENT_SECRET: "client-secret",
    FRONTEND_URL: "https://gitkut.com",
    ...overrides,
  };
}

function createProductionApp(options: { repoCache?: RepoCacheStore | null } = {}) {
  const env = createEnv();
  const app = createApp(configFromRecord(env), {
    repoCache: options.repoCache ?? null,
  });

  return { app, env };
}

function createLocalApp() {
  const env: WorkerBindings = {
    DB: database.db,
    GITHUB_CLIENT_ID: "client-id",
    GITHUB_CLIENT_SECRET: "client-secret",
  };
  const app = createApp(configFromRecord(env), { repoCache: null });

  return { app, env };
}

function createMemoryCache(): RepoCacheStore {
  const entries = new Map<string, string>();

  return {
    async match(key) {
      const body = entries.get(key);

      return body === undefined ? undefined : new Response(body);
    },
    async put(key, response) {
      entries.set(key, await response.text());
    },
  };
}

/** Answers the GitHub endpoints the API calls and records every request. */
function stubGitHub(
  replies: {
    token?: GitHubReply;
    user?: GitHubReply;
    userById?: GitHubReply;
    repos?: GitHubReply;
    following?: (url: URL) => Response;
    followers?: (url: URL) => Response;
    avatar?: GitHubReply;
  } = {},
) {
  const fetchMock = vi.fn(async (url: string, _init?: FetchInit) => {
    if (url === "https://github.com/login/oauth/access_token") {
      return (replies.token ?? (() => Response.json({ access_token: GITHUB_TOKEN })))();
    }

    if (url.startsWith("https://avatars.githubusercontent.com/")) {
      return (
        replies.avatar ??
        (() =>
          new Response(new Uint8Array([137, 80, 78, 71]), {
            headers: { "content-type": "image/png" },
          }))
      )();
    }

    if (url.startsWith("https://api.github.com/applications/")) {
      return new Response(null, { status: 204 });
    }

    if (url === "https://api.github.com/user") {
      return (replies.user ?? (() => Response.json(githubUser)))();
    }

    if (/^https:\/\/api\.github\.com\/user\/\d+\/repos/.test(url)) {
      return (replies.repos ?? (() => Response.json([githubRepo])))();
    }

    if (url.startsWith("https://api.github.com/user/")) {
      return (replies.userById ?? (() => Response.json(githubUser)))();
    }

    if (/^https:\/\/api\.github\.com\/users\/[^/]+\/following/.test(url)) {
      return (replies.following ?? (() => Response.json([])))(new URL(url));
    }

    if (/^https:\/\/api\.github\.com\/users\/[^/]+\/followers/.test(url)) {
      return (replies.followers ?? (() => Response.json([])))(new URL(url));
    }

    if (url.startsWith("https://api.github.com/users/")) {
      return (replies.repos ?? (() => Response.json([githubRepo])))();
    }

    throw new Error(`Unexpected request to ${url}`);
  });

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

function requestedUrls(fetchMock: ReturnType<typeof stubGitHub>): string[] {
  return fetchMock.mock.calls.map(([url]) => url);
}

/** Puts the user in the database and starts a session, as a sign-in does. */
async function signIn(user: GitHubUser = githubUser): Promise<string> {
  await syncGitHubUserWithD1(database.db, user);

  return createSession(database.db, getGitkutUserId(user.id));
}

function sessionCount(): Promise<number> {
  return database.db
    .prepare("SELECT COUNT(*) AS total FROM sessions")
    .first<{ total: number }>()
    .then((row) => row?.total ?? 0);
}

function cookiesNamed(response: Response, name: string): string[] {
  return response.headers
    .getSetCookie()
    .filter((cookie) => cookie.startsWith(`${name}=`));
}

function expiredCookies(response: Response, name: string): string[] {
  return cookiesNamed(response, name).filter(
    (cookie) => cookie.startsWith(`${name}=;`) && cookie.includes("Max-Age=0"),
  );
}

describe("GET /api/profiles/:slug", () => {
  beforeEach(async () => {
    await syncGitHubUserWithD1(database.db, githubUser);
  });

  it("returns the public profile with its recent repos", async () => {
    const fetchMock = stubGitHub();
    const { app, env } = createProductionApp();

    const response = await app.request(
      "https://api.gitkut.com/api/profiles/teles",
      {},
      env,
    );
    const body = (await response.json()) as {
      profile: { slug: string };
      user: unknown;
      repos: unknown[];
    };

    expect(response.status).toBe(200);
    expect(body.profile.slug).toBe("teles");
    expect(body.user).toEqual({ ...serializedUser, location: null });
    expect(body.repos).toEqual([serializedRepo]);
    expect(fetchMock.mock.calls[0]?.[1]?.headers?.Authorization).toBe(
      `Basic ${btoa("client-id:client-secret")}`,
    );
  });

  it("still returns the profile when GitHub rate limits the repo request", async () => {
    stubGitHub({
      repos: () =>
        new Response(JSON.stringify({ message: "API rate limit exceeded" }), {
          status: 403,
          headers: { "x-ratelimit-remaining": "0" },
        }),
    });
    const { app, env } = createProductionApp();

    const response = await app.request(
      "https://api.gitkut.com/api/profiles/teles",
      {},
      env,
    );
    const body = (await response.json()) as {
      user: { username: string };
      repos: unknown[];
    };

    expect(response.status).toBe(200);
    expect(body.user.username).toBe("teles");
    expect(body.repos).toEqual([]);
  });

  it("returns 404 for a profile that does not exist", async () => {
    const fetchMock = stubGitHub();
    const { app, env } = createProductionApp();

    const response = await app.request(
      "https://api.gitkut.com/api/profiles/nobody",
      {},
      env,
    );

    expect(response.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("GET /auth/github/callback", () => {
  function requestCallback(
    app: ReturnType<typeof createProductionApp>["app"],
    env: WorkerBindings,
    options: { state?: string; cookie?: string; origin?: string } = {},
  ) {
    const origin = options.origin ?? "https://api.gitkut.com";

    return app.request(
      `${origin}/auth/github/callback?code=the-code&state=${options.state ?? "the-state"}`,
      { headers: { cookie: options.cookie ?? "gitkut_oauth_state=the-state" } },
      env,
    );
  }

  it("starts a session of our own and sends a new visitor to the first steps", async () => {
    stubGitHub();
    const { app, env } = createProductionApp();

    const response = await requestCallback(app, env);
    const [sessionCookie] = cookiesNamed(response, "gitkut_session");
    const sessionId = sessionCookie?.split(";")[0]?.split("=")[1] ?? "";

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://gitkut.com/profile/welcome");
    expect(cookiesNamed(response, "gitkut_session")).toHaveLength(1);
    expect(sessionId).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(sessionCookie).toContain("HttpOnly");
    expect(sessionCookie).toContain("Secure");
    expect(sessionCookie).toContain("SameSite=Lax");
    expect(sessionCookie).toContain("Path=/");
    expect(sessionCookie).toContain("Domain=.gitkut.com");
    expect(sessionCookie).toContain(`Max-Age=${30 * 24 * 60 * 60}`);
    expect(await sessionCount()).toBe(1);

    const me = await app.request(
      "https://api.gitkut.com/api/me",
      { headers: { cookie: `gitkut_session=${sessionId}` } },
      env,
    );

    expect(me.status).toBe(200);
    expect(await me.json()).toEqual(serializedMe);
  });

  it("sends someone who has signed in before straight to the dashboard", async () => {
    stubGitHub();
    const { app, env } = createProductionApp();

    await requestCallback(app, env);
    const response = await requestCallback(app, env);

    expect(response.headers.get("location")).toBe("https://gitkut.com/dashboard");
  });

  it("never hands the GitHub token to the browser or stores it", async () => {
    stubGitHub();
    const { app, env } = createProductionApp();

    const response = await requestCallback(app, env);
    const stored = await database.db
      .prepare("SELECT id_hash, user_id, created_at, expires_at FROM sessions")
      .first<Record<string, string>>();
    const user = await database.db
      .prepare("SELECT * FROM users WHERE github_id = ?1")
      .bind(githubUser.id)
      .first<Record<string, unknown>>();

    const sentHeaders: string[] = [];
    response.headers.forEach((value, name) => sentHeaders.push(`${name}: ${value}`));

    expect(sentHeaders.join("\n")).toContain("gitkut_session=");
    expect(sentHeaders.join("\n")).not.toContain(GITHUB_TOKEN);
    expect(response.headers.getSetCookie().join("\n")).not.toContain(GITHUB_TOKEN);
    expect(await response.text()).not.toContain(GITHUB_TOKEN);
    expect(JSON.stringify(stored)).not.toContain(GITHUB_TOKEN);
    expect(JSON.stringify(user)).not.toContain(GITHUB_TOKEN);
    expect(cookiesNamed(response, "gitkut_github_token")).toHaveLength(0);
  });

  it("creates the user and the public profile on the first sign-in", async () => {
    stubGitHub();
    const { app, env } = createProductionApp();

    await requestCallback(app, env);
    const profile = await app.request(
      "https://api.gitkut.com/api/profiles/teles",
      {},
      env,
    );

    expect(profile.status).toBe(200);
  });

  it("issues a host-only, non-secure cookie in local development", async () => {
    stubGitHub();
    const { app, env } = createLocalApp();

    const response = await requestCallback(app, env, {
      origin: "http://localhost:8787",
    });
    const [sessionCookie] = cookiesNamed(response, "gitkut_session");

    expect(response.headers.get("location")).toBe(
      "http://localhost:5173/profile/welcome",
    );
    expect(sessionCookie).toContain("HttpOnly");
    expect(sessionCookie).not.toContain("Domain=");
    expect(sessionCookie).not.toContain("Secure");
  });

  it.each([
    ["the token", "", "token"],
    ["the whole grant when it still carries an old permission", "read:user", "grant"],
  ])("makes GitHub forget %s", async (_what, scope, path) => {
    const fetchMock = stubGitHub({
      token: () => Response.json({ access_token: GITHUB_TOKEN, scope }),
    });
    const { app, env } = createProductionApp();

    await requestCallback(app, env);

    const [url, init] = fetchMock.mock.calls.at(-1) ?? [];
    expect(url).toBe(`https://api.github.com/applications/client-id/${path}`);
    expect(init).toMatchObject({
      method: "DELETE",
      body: JSON.stringify({ access_token: GITHUB_TOKEN }),
    });
  });

  it("asks GitHub for no permission at all", async () => {
    const { app, env } = createProductionApp();
    const response = await app.request("https://api.gitkut.com/auth/github", {}, env);
    const url = new URL(response.headers.get("location") ?? "");

    expect(url.origin).toBe("https://github.com");
    expect(url.searchParams.has("scope")).toBe(false);
  });

  it("gives people a file with their data, and nobody else", async () => {
    const sessionId = await signIn();
    const { app, env } = createProductionApp();
    const ask = (headers: Record<string, string>) =>
      app.request("https://api.gitkut.com/api/account/export", { headers }, env);

    const response = await ask({ cookie: `gitkut_session=${sessionId}` });

    expect(response.headers.get("content-disposition")).toContain("gitkut-teles.json");
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toMatchObject({
      github: { username: "teles" },
      page: { slug: "teles" },
      sessions: [{}],
    });
    expect((await ask({})).status).toBe(401);
  });

  it("expires the old token cookie of a browser that still has one", async () => {
    stubGitHub();
    const { app, env } = createProductionApp();

    const response = await requestCallback(app, env, {
      cookie: "gitkut_oauth_state=the-state; gitkut_github_token=gho_old",
    });
    const expired = expiredCookies(response, "gitkut_github_token");

    expect(expired).toHaveLength(2);
    expect(expired.some((cookie) => cookie.includes("Domain=.gitkut.com"))).toBe(true);
  });

  it("refuses a callback whose state does not match the one it issued", async () => {
    const fetchMock = stubGitHub();
    const { app, env } = createProductionApp();

    const response = await requestCallback(app, env, { state: "forged" });

    // The person is in a browser, so they go back to a page that says so.
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://gitkut.com/?login=error");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(cookiesNamed(response, "gitkut_session")).toHaveLength(0);
    expect(await sessionCount()).toBe(0);
  });

  it("returns to the landing page when GitHub does not confirm who signed in", async () => {
    stubGitHub({ user: () => new Response("Bad gateway", { status: 502 }) });
    const { app, env } = createProductionApp();

    const response = await requestCallback(app, env);

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://gitkut.com/?login=error");
    expect(cookiesNamed(response, "gitkut_session")).toHaveLength(0);
    expect(await sessionCount()).toBe(0);
  });

  it.each([
    ["refuses the code", () => Response.json({ error: "bad_verification_code" })],
    ["fails", () => new Response("Bad gateway", { status: 502 })],
    ["answers something that is not JSON", () => new Response("<html>")],
  ])(
    "returns to the landing page when GitHub %s in the token exchange",
    async (_what, token) => {
      stubGitHub({ token });
      const { app, env } = createProductionApp();

      const response = await requestCallback(app, env);

      expect(response.status).toBe(302);
      expect(response.headers.get("location")).toBe("https://gitkut.com/?login=error");
      expect(cookiesNamed(response, "gitkut_session")).toHaveLength(0);
      expect(await sessionCount()).toBe(0);
    },
  );
});

describe("signed-in requests", () => {
  it("answers /api/me from the database without calling GitHub", async () => {
    const sessionId = await signIn();
    const fetchMock = stubGitHub();
    const { app, env } = createProductionApp();

    const response = await app.request(
      "https://api.gitkut.com/api/me",
      { headers: { cookie: `gitkut_session=${sessionId}` } },
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(serializedMe);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers /api/profile with the Gitkut profile of the session", async () => {
    const sessionId = await signIn();
    const fetchMock = stubGitHub();
    const { app, env } = createProductionApp();

    const response = await app.request(
      "https://api.gitkut.com/api/profile",
      { headers: { cookie: `gitkut_session=${sessionId}` } },
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      userId: "github:762639",
      username: "teles",
      slug: "teles",
      mood: "Hacking",
      isPublic: true,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("re-reads the user from GitHub once the stored copy is ten minutes old", async () => {
    const sessionId = await signIn();
    const fetchMock = stubGitHub({
      userById: () =>
        Response.json({ ...githubUser, followers: 300, name: "Teles M." }),
    });
    const { app, env } = createProductionApp();
    const request = () =>
      app.request(
        "https://api.gitkut.com/api/me",
        { headers: { cookie: `gitkut_session=${sessionId}` } },
        env,
      );

    vi.setSystemTime(NOW + 9 * MINUTE);
    const fresh = (await (await request()).json()) as { followers: number };

    expect(fresh.followers).toBe(205);
    expect(fetchMock).not.toHaveBeenCalled();

    vi.setSystemTime(NOW + 11 * MINUTE);
    const renewed = await (await request()).json();

    // The name is the one on their Gitkut page, which GitHub does not change.
    expect(renewed).toEqual({ ...serializedMe, followers: 300 });
    expect(requestedUrls(fetchMock)).toEqual(["https://api.github.com/user/762639"]);
    expect(fetchMock.mock.calls[0]?.[1]?.headers?.Authorization).toBe(
      `Basic ${btoa("client-id:client-secret")}`,
    );

    await request();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  // What the runtime gives a Worker to finish work after the response.
  function backgroundWork() {
    const tasks: Promise<unknown>[] = [];
    const context = {
      waitUntil: (task: Promise<unknown>) => void tasks.push(task),
      passThroughOnException: () => {},
      props: {},
    } as unknown as ExecutionContext;

    return { context, tasks, finish: () => Promise.all(tasks) };
  }

  it("answers with an old copy at once and renews it after the response", async () => {
    const sessionId = await signIn();
    let answerGitHub = () => {};
    const waiting = new Promise<void>((resolve) => (answerGitHub = resolve));
    const fetchMock = vi.fn(async (_url: string) => {
      await waiting;

      return Response.json({ ...githubUser, followers: 300 });
    });

    vi.stubGlobal("fetch", fetchMock);
    const { app, env } = createProductionApp();
    const work = backgroundWork();
    const followers = async (query = "") => {
      const response = await app.request(
        `https://api.gitkut.com/api/me${query}`,
        { headers: { cookie: `gitkut_session=${sessionId}` } },
        env,
        work.context,
      );

      return ((await response.json()) as { followers: number }).followers;
    };

    vi.setSystemTime(NOW + 11 * MINUTE);
    // GitHub has not answered yet, and the page does not wait for it.
    expect(await followers()).toBe(205);
    expect(work.tasks).toHaveLength(1);

    answerGitHub();
    await work.finish();
    expect(await followers()).toBe(300);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("waits for GitHub when asked to refresh or when the copy is a day old", async () => {
    const sessionId = await signIn();
    let followers = 300;

    stubGitHub({ userById: () => Response.json({ ...githubUser, followers }) });
    const { app, env } = createProductionApp();
    const work = backgroundWork();
    const request = async (query = "") => {
      const response = await app.request(
        `https://api.gitkut.com/api/me${query}`,
        { headers: { cookie: `gitkut_session=${sessionId}` } },
        env,
        work.context,
      );

      return ((await response.json()) as { followers: number }).followers;
    };

    vi.setSystemTime(NOW + 11 * MINUTE);
    expect(await request("?refresh=1")).toBe(300);

    followers = 400;
    vi.setSystemTime(NOW + 26 * 60 * MINUTE);
    expect(await request()).toBe(400);
    expect(work.tasks).toHaveLength(0);
  });

  it("does not bring back an account deleted while GitHub was answering", async () => {
    const sessionId = await signIn();
    let answerGitHub = () => {};
    const waiting = new Promise<void>((resolve) => (answerGitHub = resolve));

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        await waiting;

        return Response.json(githubUser);
      }),
    );
    const { app, env } = createProductionApp();
    const work = backgroundWork();

    vi.setSystemTime(NOW + 11 * MINUTE);
    await app.request(
      "https://api.gitkut.com/api/me",
      { headers: { cookie: `gitkut_session=${sessionId}` } },
      env,
      work.context,
    );
    const deleted = await app.request(
      "https://api.gitkut.com/api/account",
      {
        method: "DELETE",
        headers: {
          cookie: `gitkut_session=${sessionId}`,
          origin: "https://gitkut.com",
          "content-type": "application/json",
        },
        body: JSON.stringify({ confirm: "teles" }),
      },
      env,
      work.context,
    );

    expect(deleted.status).toBe(200);
    answerGitHub();
    await work.finish();

    const profile = await app.request(
      "https://api.gitkut.com/api/profiles/teles",
      {},
      env,
      work.context,
    );

    expect(profile.status).toBe(404);
  });

  it("keeps answering from the stored copy while GitHub is failing", async () => {
    const sessionId = await signIn();
    const fetchMock = stubGitHub({
      userById: () => new Response("Bad gateway", { status: 502 }),
    });
    const { app, env } = createProductionApp();

    vi.setSystemTime(NOW + 11 * MINUTE);
    const response = await app.request(
      "https://api.gitkut.com/api/me",
      { headers: { cookie: `gitkut_session=${sessionId}` } },
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(serializedMe);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(cookiesNamed(response, "gitkut_session")).toHaveLength(0);
  });

  it("lets the Refresh button force a re-read, at most once a minute", async () => {
    const sessionId = await signIn();
    const fetchMock = stubGitHub({
      userById: () => Response.json({ ...githubUser, followers: 300 }),
    });
    const { app, env } = createProductionApp();
    const refresh = () =>
      app.request(
        "https://api.gitkut.com/api/me?refresh=1",
        { headers: { cookie: `gitkut_session=${sessionId}` } },
        env,
      );

    vi.setSystemTime(NOW + 30 * 1000);
    const tooSoon = (await (await refresh()).json()) as { followers: number };

    expect(tooSoon.followers).toBe(205);
    expect(fetchMock).not.toHaveBeenCalled();

    vi.setSystemTime(NOW + 2 * MINUTE);
    const forced = (await (await refresh()).json()) as { followers: number };

    expect(forced.followers).toBe(300);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("serves the dashboard and the public profile from the same repo cache", async () => {
    const sessionId = await signIn();
    const fetchMock = stubGitHub();
    const { app, env } = createProductionApp({ repoCache: createMemoryCache() });
    const requestRepos = (query = "") =>
      app.request(
        `https://api.gitkut.com/api/repos${query}`,
        { headers: { cookie: `gitkut_session=${sessionId}` } },
        env,
      );

    const first = await requestRepos();

    expect(first.status).toBe(200);
    expect(await first.json()).toEqual([serializedRepo]);
    expect(requestedUrls(fetchMock)).toEqual([
      "https://api.github.com/user/762639/repos?sort=updated&direction=desc&per_page=100&page=1",
    ]);
    expect(fetchMock.mock.calls[0]?.[1]?.headers?.Authorization).toBe(
      `Basic ${btoa("client-id:client-secret")}`,
    );

    await requestRepos();
    const profile = await app.request(
      "https://api.gitkut.com/api/profiles/teles",
      {},
      env,
    );

    expect(((await profile.json()) as { repos: unknown[] }).repos).toEqual([
      serializedRepo,
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.setSystemTime(NOW + 2 * MINUTE);
    await requestRepos();

    expect(fetchMock).toHaveBeenCalledTimes(1);

    await requestRepos("?refresh=1");

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("answers /api/repos with an empty list when GitHub fails and nothing is cached", async () => {
    const sessionId = await signIn();
    stubGitHub({ repos: () => new Response("Bad gateway", { status: 502 }) });
    const { app, env } = createProductionApp();

    const response = await app.request(
      "https://api.gitkut.com/api/repos",
      { headers: { cookie: `gitkut_session=${sessionId}` } },
      env,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([]);
  });

  it("keeps two signed-in users apart", async () => {
    const teles = await signIn();
    const other = await signIn({
      ...githubUser,
      id: 1,
      login: "mojombo",
      name: "Tom",
      html_url: "https://github.com/mojombo",
    });
    stubGitHub();
    const { app, env } = createProductionApp();
    const usernameFor = async (sessionId: string) => {
      const response = await app.request(
        "https://api.gitkut.com/api/me",
        { headers: { cookie: `gitkut_session=${sessionId}` } },
        env,
      );

      return ((await response.json()) as { username: string }).username;
    };

    expect(await usernameFor(teles)).toBe("teles");
    expect(await usernameFor(other)).toBe("mojombo");
  });
});

describe("requests without a valid session", () => {
  it.each(SESSION_ROUTES)("answers 401 on %s when no cookie is sent", async (path) => {
    const fetchMock = stubGitHub();
    const { app, env } = createProductionApp();

    const response = await app.request(`https://api.gitkut.com${path}`, {}, env);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "User is not authenticated." });
    expect(response.headers.getSetCookie()).toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(SESSION_ROUTES)(
    "answers 401 on %s and expires a cookie that matches no session",
    async (path) => {
      await signIn();
      const fetchMock = stubGitHub();
      const { app, env } = createProductionApp();

      const response = await app.request(
        `https://api.gitkut.com${path}`,
        {
          headers: {
            cookie: "gitkut_session=not-a-session",
            origin: "https://gitkut.com",
          },
        },
        env,
      );
      const expired = expiredCookies(response, "gitkut_session");

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: "User is not authenticated." });
      expect(expired).toHaveLength(2);
      expect(expired.some((cookie) => cookie.includes("Domain=.gitkut.com"))).toBe(
        true,
      );
      expect(expired.some((cookie) => !cookie.includes("Domain="))).toBe(true);
      expect(response.headers.get("access-control-allow-origin")).toBe(
        "https://gitkut.com",
      );
      expect(response.headers.get("access-control-allow-credentials")).toBe("true");
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each(SESSION_ROUTES)(
    "does not accept a GitHub token as the session on %s",
    async (path) => {
      await signIn();
      const fetchMock = stubGitHub();
      const { app, env } = createProductionApp();

      const asLegacyCookie = await app.request(
        `https://api.gitkut.com${path}`,
        { headers: { cookie: `gitkut_github_token=${GITHUB_TOKEN}` } },
        env,
      );
      const asSessionCookie = await app.request(
        `https://api.gitkut.com${path}`,
        { headers: { cookie: `gitkut_session=${GITHUB_TOKEN}` } },
        env,
      );
      const asBearer = await app.request(
        `https://api.gitkut.com${path}`,
        { headers: { authorization: `Bearer ${GITHUB_TOKEN}` } },
        env,
      );

      expect(asLegacyCookie.status).toBe(401);
      expect(expiredCookies(asLegacyCookie, "gitkut_github_token")).toHaveLength(2);
      expect(asSessionCookie.status).toBe(401);
      expect(asBearer.status).toBe(401);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("ends a session thirty days after the sign-in", async () => {
    const sessionId = await signIn();
    stubGitHub();
    const { app, env } = createProductionApp();
    const request = () =>
      app.request(
        "https://api.gitkut.com/api/me",
        { headers: { cookie: `gitkut_session=${sessionId}` } },
        env,
      );

    vi.setSystemTime(NOW + 29 * DAY);
    expect((await request()).status).toBe(200);

    vi.setSystemTime(NOW + 30 * DAY);
    const expired = await request();

    expect(expired.status).toBe(401);
    expect(expiredCookies(expired, "gitkut_session")).toHaveLength(2);
  });

  it("does not accept the stored hash of a session as the session", async () => {
    const sessionId = await signIn();
    const { app, env } = createProductionApp();

    const response = await app.request(
      "https://api.gitkut.com/api/me",
      { headers: { cookie: `gitkut_session=${await hashSessionId(sessionId)}` } },
      env,
    );

    expect(response.status).toBe(401);
  });
});

describe("POST /auth/logout", () => {
  it("ends the session on the server and expires the cookie it was issued with", async () => {
    const sessionId = await signIn();
    const otherDevice = await signIn();
    const { app, env } = createProductionApp();

    const response = await app.request(
      "https://api.gitkut.com/auth/logout",
      {
        method: "POST",
        headers: {
          cookie: `gitkut_session=${sessionId}`,
          origin: "https://gitkut.com",
        },
      },
      env,
    );
    const expired = expiredCookies(response, "gitkut_session");
    const statusFor = async (id: string) =>
      (
        await app.request(
          "https://api.gitkut.com/api/me",
          { headers: { cookie: `gitkut_session=${id}` } },
          env,
        )
      ).status;

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(expired).toHaveLength(2);
    expect(
      expired.filter((cookie) => cookie.includes("Domain=.gitkut.com")),
    ).toHaveLength(1);
    expect(expired.filter((cookie) => !cookie.includes("Domain="))).toHaveLength(1);
    expect(expired.every((cookie) => cookie.includes("Path=/"))).toBe(true);
    expect(await statusFor(sessionId)).toBe(401);
    expect(await statusFor(otherDevice)).toBe(200);
    expect(await sessionCount()).toBe(1);
  });

  it("expires the host-only cookie when logging out of a local setup", async () => {
    const sessionId = await signIn();
    const { app, env } = createLocalApp();

    const response = await app.request(
      "http://localhost:8787/auth/logout",
      {
        method: "POST",
        headers: {
          cookie: `gitkut_session=${sessionId}`,
          origin: "http://localhost:5173",
        },
      },
      env,
    );
    const expired = expiredCookies(response, "gitkut_session");

    expect(response.status).toBe(200);
    expect(expired).toHaveLength(1);
    expect(expired[0]).not.toContain("Domain=");
    expect(await sessionCount()).toBe(0);
  });

  it("also expires the old token cookie of a browser that still has one", async () => {
    const { app, env } = createProductionApp();

    const response = await app.request(
      "https://api.gitkut.com/auth/logout",
      {
        method: "POST",
        headers: {
          cookie: "gitkut_github_token=gho_old",
          origin: "https://gitkut.com",
        },
      },
      env,
    );

    expect(response.status).toBe(200);
    expect(expiredCookies(response, "gitkut_github_token")).toHaveLength(2);
  });

  it.each([
    ["another site", { origin: "https://evil.example" }],
    ["a localhost page", { origin: "http://localhost:5173" }],
    ["an opaque origin", { origin: "null" }],
    ["no Origin header at all", {}],
  ])("refuses a logout that comes from %s", async (_label, originHeader) => {
    const sessionId = await signIn();
    const { app, env } = createProductionApp();

    const response = await app.request(
      "https://api.gitkut.com/auth/logout",
      {
        method: "POST",
        headers: { cookie: `gitkut_session=${sessionId}`, ...originHeader },
      },
      env,
    );

    expect(response.status).toBe(403);
    expect(response.headers.getSetCookie()).toHaveLength(0);
    expect(await sessionCount()).toBe(1);
  });

  it("accepts a logout from the www origin listed in CORS_ALLOWED_ORIGINS", async () => {
    const env = createEnv({
      CORS_ALLOWED_ORIGINS: "https://gitkut.com,https://www.gitkut.com",
    });
    const app = createApp(configFromRecord(env), { repoCache: null });

    const response = await app.request(
      "https://api.gitkut.com/auth/logout",
      { method: "POST", headers: { origin: "https://www.gitkut.com" } },
      env,
    );

    expect(response.status).toBe(200);
  });
});

describe("response hardening", () => {
  it("sends the security headers on every HTTPS response", async () => {
    const { app, env } = createProductionApp();

    for (const path of ["/health", "/", "/does-not-exist"]) {
      const response = await app.request(`https://api.gitkut.com${path}`, {}, env);

      expect(response.headers.get("strict-transport-security")).toBe(
        "max-age=31536000",
      );
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
      expect(response.headers.get("x-frame-options")).toBe("DENY");
      expect(response.headers.get("content-security-policy")).toBe(
        "default-src 'none'; frame-ancestors 'none'",
      );
    }
  });

  it("lets a badge show the photo it carries, and nothing else", async () => {
    await signIn();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 404 })),
    );

    const env = createEnv();
    const app = createApp(configFromRecord(env), {
      repoCache: null,
      fontMetrics: () => ({
        has: () => true,
        width: (text, size) => text.length * size,
      }),
    });

    for (const file of ["badge.svg", "badge-card.svg", "badge-scraps.svg"]) {
      const response = await app.request(
        `https://api.gitkut.com/api/profiles/teles/${file}`,
        {},
        env,
      );

      expect(response.headers.get("content-type")).toContain("image/svg+xml");
      expect(response.headers.get("content-security-policy")).toBe(
        "default-src 'none'; img-src data:; frame-ancestors 'none'; sandbox",
      );
    }
  });

  it("answers 500 with the security headers when the database fails", async () => {
    const env = createEnv({
      DB: {
        prepare() {
          throw new Error("D1 is unavailable");
        },
      } as unknown as D1Database,
    });
    const app = createApp(configFromRecord(env), { repoCache: null });

    const response = await app.request(
      "https://api.gitkut.com/api/me",
      { headers: { cookie: "gitkut_session=anything" } },
      env,
    );

    expect(response.status).toBe(500);
    expect(response.headers.get("strict-transport-security")).toBe("max-age=31536000");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.getSetCookie()).toHaveLength(0);
  });

  it.each([...SESSION_ROUTES, "/auth/github"])(
    "forbids caching the session-dependent response of %s",
    async (path) => {
      const { app, env } = createProductionApp();

      const response = await app.request(`https://api.gitkut.com${path}`, {}, env);

      expect(response.headers.get("cache-control")).toBe("no-store");
    },
  );

  it("forbids caching what a signed-in user is sent", async () => {
    const sessionId = await signIn();
    stubGitHub();
    const { app, env } = createProductionApp();

    for (const path of SESSION_ROUTES) {
      const response = await app.request(
        `https://api.gitkut.com${path}`,
        { headers: { cookie: `gitkut_session=${sessionId}` } },
        env,
      );

      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");
    }
  });

  it("forbids caching the logout response", async () => {
    const { app, env } = createProductionApp();

    const response = await app.request(
      "https://api.gitkut.com/auth/logout",
      { method: "POST", headers: { origin: "https://gitkut.com" } },
      env,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("leaves public responses cacheable", async () => {
    await syncGitHubUserWithD1(database.db, githubUser);
    stubGitHub();
    const { app, env } = createProductionApp();

    const profile = await app.request(
      "https://api.gitkut.com/api/profiles/teles",
      {},
      env,
    );
    const health = await app.request("https://api.gitkut.com/health", {}, env);

    expect(profile.status).toBe(200);
    expect(profile.headers.get("cache-control")).toBeNull();
    expect(health.headers.get("cache-control")).toBeNull();
  });

  it("redirects plain HTTP requests to HTTPS before running any route", async () => {
    const fetchMock = stubGitHub();
    const { app, env } = createProductionApp();

    const response = await app.request(
      "http://api.gitkut.com/api/profiles/teles?tab=repos",
      {},
      env,
    );

    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toBe(
      "https://api.gitkut.com/api/profiles/teles?tab=repos",
    );
    expect(response.headers.get("strict-transport-security")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps the method when redirecting a plain HTTP POST", async () => {
    const sessionId = await signIn();
    const { app, env } = createProductionApp();

    const response = await app.request(
      "http://api.gitkut.com/auth/logout",
      {
        method: "POST",
        headers: {
          cookie: `gitkut_session=${sessionId}`,
          origin: "https://gitkut.com",
        },
      },
      env,
    );

    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe("https://api.gitkut.com/auth/logout");
    expect(response.headers.getSetCookie()).toHaveLength(0);
    expect(await sessionCount()).toBe(1);
  });

  it.each(["http://localhost:8787/health", "http://127.0.0.1:8787/health"])(
    "serves %s over plain HTTP in local development",
    async (url) => {
      const { app, env } = createLocalApp();

      const response = await app.request(url, {}, env);

      expect(response.status).toBe(200);
      expect(response.headers.get("strict-transport-security")).toBeNull();
      expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    },
  );

  it("refuses credentialed requests from localhost pages in production", async () => {
    const { app, env } = createProductionApp();

    const response = await app.request(
      "https://api.gitkut.com/health",
      { headers: { origin: "http://localhost:5173" } },
      env,
    );

    expect(response.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("still answers the deployed web app with CORS headers", async () => {
    const { app, env } = createProductionApp();

    const response = await app.request(
      "https://api.gitkut.com/health",
      { headers: { origin: "https://gitkut.com" } },
      env,
    );

    expect(response.headers.get("access-control-allow-origin")).toBe(
      "https://gitkut.com",
    );
    expect(response.headers.get("access-control-allow-credentials")).toBe("true");
  });

  it("accepts localhost pages while the web app runs locally", async () => {
    const { app, env } = createLocalApp();

    const response = await app.request(
      "http://localhost:8787/health",
      { headers: { origin: "http://localhost:5173" } },
      env,
    );

    expect(response.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:5173",
    );
  });
});

describe("scrapbook", () => {
  type ScrapBody = {
    id: string;
    message: string;
    createdAt: string;
    authorUsername: string | null;
    authorName: string;
    authorAvatarUrl: string | null;
    authorSlug: string | null;
    onReadme: boolean;
  };
  type ScrapListBody = {
    scraps: ScrapBody[];
    page: number;
    pageSize: number;
    total: number;
  };
  type App = ReturnType<typeof createProductionApp>["app"];

  let app: App;
  let env: WorkerBindings;
  let teles: string;
  let octo: string;

  beforeEach(async () => {
    stubGitHub();
    ({ app, env } = createProductionApp());
    teles = await signIn(githubUser);
    octo = await signIn(octocat);
  });

  function postScrap(
    options: {
      slug?: string;
      session?: string | null;
      message?: unknown;
      origin?: string | null;
      body?: string;
    } = {},
  ) {
    const session = options.session === undefined ? octo : options.session;
    const origin = options.origin === undefined ? "https://gitkut.com" : options.origin;

    return app.request(
      `https://api.gitkut.com/api/profiles/${options.slug ?? "teles"}/scraps`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(origin ? { origin } : {}),
          ...(session ? { cookie: `gitkut_session=${session}` } : {}),
        },
        body: options.body ?? JSON.stringify({ message: options.message ?? "Oi!" }),
      },
      env,
    );
  }

  /** Writes a scrap as octocat on teles's page and returns it. */
  async function writeScrap(
    message: string,
    options: { slug?: string; session?: string } = {},
  ): Promise<ScrapBody> {
    const response = await postScrap({ ...options, message });

    expect(response.status).toBe(201);

    return ((await response.json()) as { scrap: ScrapBody }).scrap;
  }

  async function listScraps(
    path = "/api/profiles/teles/scraps",
  ): Promise<ScrapListBody> {
    const response = await app.request(`https://api.gitkut.com${path}`, {}, env);

    expect(response.status).toBe(200);

    return (await response.json()) as ScrapListBody;
  }

  function deleteScrap(
    id: string,
    options: { session?: string | null; origin?: string } = {},
  ) {
    const session = options.session === undefined ? teles : options.session;

    return app.request(
      `https://api.gitkut.com/api/scraps/${id}`,
      {
        method: "DELETE",
        headers: {
          origin: options.origin ?? "https://gitkut.com",
          ...(session ? { cookie: `gitkut_session=${session}` } : {}),
        },
      },
      env,
    );
  }

  async function me(session: string) {
    const response = await app.request(
      "https://api.gitkut.com/api/me",
      { headers: { cookie: `gitkut_session=${session}` } },
      env,
    );

    return (await response.json()) as {
      newScraps: number;
      scrapsSeenAt: string | null;
    };
  }

  function markSeen(session: string | null = teles, origin = "https://gitkut.com") {
    return app.request(
      "https://api.gitkut.com/api/scrapbook/seen",
      {
        method: "POST",
        headers: {
          origin,
          ...(session ? { cookie: `gitkut_session=${session}` } : {}),
        },
      },
      env,
    );
  }

  function scrapRows(): Promise<number> {
    return database.db
      .prepare("SELECT COUNT(*) AS total FROM scraps")
      .first<{ total: number }>()
      .then((row) => row?.total ?? 0);
  }

  describe("reading", () => {
    it("starts empty", async () => {
      expect(await listScraps()).toEqual({
        scraps: [],
        page: 1,
        pageSize: 10,
        total: 0,
      });
    });

    it("lists the newest scrap first, with who wrote it", async () => {
      await writeScrap("first");
      vi.setSystemTime(NOW + MINUTE);
      await writeScrap("second");

      const body = await listScraps();

      expect(body.total).toBe(2);
      expect(body.scraps.map((scrap) => scrap.message)).toEqual(["second", "first"]);
      expect(body.scraps[0]).toEqual({
        id: expect.stringMatching(/^[0-9a-f-]{36}$/),
        message: "second",
        createdAt: new Date(NOW + MINUTE).toISOString(),
        authorUsername: "octocat",
        authorName: "The Octocat",
        authorAvatarUrl: octocat.avatar_url,
        authorSlug: "octocat",
        onReadme: false,
        replyTo: null,
        replies: [],
      });
    });

    it("can be read by anyone, signed in or not", async () => {
      await writeScrap("public");

      const response = await app.request(
        "https://api.gitkut.com/api/profiles/teles/scraps",
        { headers: { origin: "https://gitkut.com" } },
        env,
      );

      expect(response.status).toBe(200);
      expect(response.headers.get("access-control-allow-origin")).toBe(
        "https://gitkut.com",
      );
    });

    it("splits the list into pages", async () => {
      for (let index = 1; index <= 12; index += 1) {
        // One scrap every 20 seconds stays inside the posting limit.
        vi.setSystemTime(NOW + index * 20 * 1000);
        await writeScrap(`scrap ${index}`);
      }

      const first = await listScraps();
      const second = await listScraps("/api/profiles/teles/scraps?page=2");
      const beyond = await listScraps("/api/profiles/teles/scraps?page=9");

      expect(first.total).toBe(12);
      expect(first.scraps).toHaveLength(10);
      expect(first.scraps[0]?.message).toBe("scrap 12");
      expect(second.page).toBe(2);
      expect(second.scraps.map((scrap) => scrap.message)).toEqual([
        "scrap 2",
        "scrap 1",
      ]);
      expect(beyond.scraps).toEqual([]);
      expect(beyond.total).toBe(12);
    });

    it("accepts a smaller page and caps a larger one", async () => {
      for (let index = 1; index <= 4; index += 1) {
        vi.setSystemTime(NOW + index * 20 * 1000);
        await writeScrap(`scrap ${index}`);
      }

      const small = await listScraps("/api/profiles/teles/scraps?limit=3");
      const huge = await listScraps("/api/profiles/teles/scraps?limit=5000");

      expect(small.pageSize).toBe(3);
      expect(small.scraps).toHaveLength(3);
      expect(huge.pageSize).toBe(20);
    });

    it.each(["0", "-1", "abc", "1.5", "1e3"])(
      "falls back to the first page for page=%s",
      async (page) => {
        await writeScrap("only one");

        const body = await listScraps(`/api/profiles/teles/scraps?page=${page}`);

        expect(body.page).toBe(1);
        expect(body.scraps).toHaveLength(1);
      },
    );

    it("returns 404 for a profile that does not exist", async () => {
      const response = await app.request(
        "https://api.gitkut.com/api/profiles/nobody/scraps",
        {},
        env,
      );

      expect(response.status).toBe(404);
    });

    it("shows the author's current name instead of the one stored with the scrap", async () => {
      await writeScrap("hello");
      await syncGitHubUserWithD1(database.db, { ...octocat, login: "octocat-renamed" });
      await database.db
        .prepare("UPDATE profiles SET display_name = ?1 WHERE user_id = ?2")
        .bind("Mona", getGitkutUserId(octocat.id))
        .run();

      const [scrap] = (await listScraps()).scraps;

      expect(scrap?.authorName).toBe("Mona");
      expect(scrap?.authorUsername).toBe("octocat-renamed");
    });

    it("keeps a scrap readable after its author's account is gone", async () => {
      await writeScrap("I was here");
      await database.db
        .prepare("DELETE FROM users WHERE id = ?1")
        .bind(getGitkutUserId(octocat.id))
        .run();

      const [scrap] = (await listScraps()).scraps;

      expect(scrap).toMatchObject({
        message: "I was here",
        authorName: "The Octocat",
        authorUsername: "octocat",
        authorSlug: null,
        onReadme: false,
      });
    });

    it("does not link to an author whose profile is private", async () => {
      await writeScrap("shy");
      await database.db
        .prepare("UPDATE profiles SET is_public = 0 WHERE user_id = ?1")
        .bind(getGitkutUserId(octocat.id))
        .run();

      const [scrap] = (await listScraps()).scraps;

      expect(scrap?.authorSlug).toBeNull();
      expect(scrap?.authorUsername).toBe("octocat");
    });
  });

  describe("writing", () => {
    it("stores the scrap under the signed-in author", async () => {
      const response = await postScrap({ message: "Valeu pelo review!" });
      const body = (await response.json()) as { scrap: ScrapBody };

      expect(response.status).toBe(201);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(body.scrap).toMatchObject({
        message: "Valeu pelo review!",
        authorUsername: "octocat",
        authorSlug: "octocat",
        onReadme: false,
        createdAt: new Date(NOW).toISOString(),
      });
      expect((await listScraps()).scraps[0]?.id).toBe(body.scrap.id);
    });

    it("ignores an author named in the request", async () => {
      const response = await postScrap({
        body: JSON.stringify({
          message: "trust me",
          authorUsername: "teles",
          authorName: "Teles",
          author_user_id: getGitkutUserId(githubUser.id),
        }),
      });
      const { scrap } = (await response.json()) as { scrap: ScrapBody };

      expect(response.status).toBe(201);
      expect(scrap.authorUsername).toBe("octocat");
      expect(scrap.authorName).toBe("The Octocat");
    });

    it("lets people write on their own page", async () => {
      const scrap = await writeScrap("note to self", { session: teles });

      expect(scrap.authorUsername).toBe("teles");
    });

    it("tidies the text before storing it", async () => {
      const scrap = await writeScrap(
        "  line one  \r\n\r\n\r\n\r\nline\ttwo\u202E\u0000  ",
      );

      expect(scrap.message).toBe("line one\n\nline two");
    });

    it("stores markup as plain text", async () => {
      const message = '<img src=x onerror="alert(1)"> & <b>bold</b>';

      expect((await writeScrap(message)).message).toBe(message);
    });

    it("requires a session", async () => {
      const response = await postScrap({ session: null });

      expect(response.status).toBe(401);
      expect(await scrapRows()).toBe(0);
    });

    it("does not accept a session that has expired", async () => {
      vi.setSystemTime(NOW + 31 * DAY);

      const response = await postScrap();

      expect(response.status).toBe(401);
      expect(await scrapRows()).toBe(0);
    });

    it.each([
      ["an empty message", JSON.stringify({ message: "" })],
      ["only spaces", JSON.stringify({ message: " \n \t " })],
      ["only invisible characters", JSON.stringify({ message: "\u200B\u2060\uFEFF" })],
      ["a message that is too long", JSON.stringify({ message: "a".repeat(501) })],
      ["a message that is not text", JSON.stringify({ message: { $ne: "" } })],
      ["no message", JSON.stringify({})],
      ["a list instead of an object", JSON.stringify(["hello"])],
      ["a body that is not JSON", "message=hello"],
      [
        "an oversized body",
        JSON.stringify({ message: "ok", padding: "x".repeat(9000) }),
      ],
    ])("refuses %s", async (_name, body) => {
      const response = await postScrap({ body });

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ code: "invalid_message" });
      expect(await scrapRows()).toBe(0);
    });

    it("accepts a message of exactly 500 characters, counting an emoji as one", async () => {
      const message = `${"a".repeat(499)}🎉`;

      expect((await writeScrap(message)).message).toBe(message);
    });

    it("returns 404 for a profile that does not exist or is private", async () => {
      await database.db
        .prepare("UPDATE profiles SET is_public = 0 WHERE user_id = ?1")
        .bind(getGitkutUserId(githubUser.id))
        .run();

      const unknown = await postScrap({ slug: "nobody" });
      const hidden = await postScrap({ slug: "teles" });

      expect(unknown.status).toBe(404);
      expect(hidden.status).toBe(404);
      expect(await scrapRows()).toBe(0);
    });

    it.each([
      ["another site", "https://evil.example"],
      ["no origin at all", null],
    ])("refuses a request sent from %s", async (_name, origin) => {
      const response = await postScrap({ origin });

      expect(response.status).toBe(403);
      expect(await scrapRows()).toBe(0);
    });

    it("limits how fast one person can write, across every scrapbook", async () => {
      for (let index = 0; index < 5; index += 1) {
        await writeScrap(`scrap ${index}`, { slug: index % 2 ? "teles" : "octocat" });
      }

      const sixth = await postScrap({ message: "one too many" });

      expect(sixth.status).toBe(429);
      expect(sixth.headers.get("retry-after")).toBe("60");
      expect(await sixth.json()).toMatchObject({ code: "rate_limited" });
      expect(await scrapRows()).toBe(5);

      // Other people are not held back by it.
      expect((await postScrap({ session: teles })).status).toBe(201);

      vi.setSystemTime(NOW + MINUTE + 1000);

      expect((await postScrap({ message: "after the wait" })).status).toBe(201);
    });

    it("does not let scraps racing each other slip past the minute limit", async () => {
      const attempts = await Promise.all(
        Array.from({ length: SCRAP_LIMITS.perMinute + 5 }, (_, index) =>
          postScrap({ message: `race ${index}` }),
        ),
      );
      const written = attempts.filter((response) => response.status === 201);

      expect(written).toHaveLength(SCRAP_LIMITS.perMinute);
      expect(await scrapRows()).toBe(SCRAP_LIMITS.perMinute);
    });

    it("keeps counting scraps that were deleted", async () => {
      for (let index = 0; index < 5; index += 1) {
        const scrap = await writeScrap(`scrap ${index}`);

        expect((await deleteScrap(scrap.id, { session: octo })).status).toBe(200);
      }

      expect((await postScrap()).status).toBe(429);
    });

    it("limits how many scraps one person can write in a day", async () => {
      const author = getGitkutUserId(octocat.id);
      const owner = getGitkutUserId(githubUser.id);

      await database.db.batch(
        Array.from({ length: 100 }, (_, index) =>
          database.db
            .prepare(
              "INSERT INTO scraps (id, profile_user_id, author_user_id, author_name, message, created_at) VALUES (?1, ?2, ?3, 'The Octocat', 'earlier', ?4)",
            )
            .bind(
              `seed-${index}`,
              owner,
              author,
              new Date(NOW - 2 * 60 * MINUTE - index * 1000).toISOString(),
            ),
        ),
      );

      const blocked = await postScrap();

      expect(blocked.status).toBe(429);
      // The author waits until the oldest of the day's scraps leaves the 24h
      // window and frees a slot, not a flat hour that would only earn a 429.
      const oldest = NOW - 2 * 60 * MINUTE - 99 * 1000;
      expect(blocked.headers.get("retry-after")).toBe(
        String(Math.ceil((oldest + DAY - NOW) / 1000)),
      );

      vi.setSystemTime(NOW + DAY);

      expect((await postScrap()).status).toBe(201);
    });
  });

  describe("deleting", () => {
    it("lets the owner of the page remove a scrap", async () => {
      const scrap = await writeScrap("to be removed");

      const response = await deleteScrap(scrap.id, { session: teles });

      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect((await listScraps()).total).toBe(0);
      // The row stays, marked as deleted.
      expect(await scrapRows()).toBe(1);
    });

    it("lets the author remove their own scrap", async () => {
      const scrap = await writeScrap("changed my mind");

      expect((await deleteScrap(scrap.id, { session: octo })).status).toBe(200);
      expect((await listScraps()).total).toBe(0);
    });

    it("does not let anyone else remove it", async () => {
      const scrap = await writeScrap("stays");
      const stranger = await signIn(hubot);

      const response = await deleteScrap(scrap.id, { session: stranger });

      expect(response.status).toBe(404);
      expect((await listScraps()).total).toBe(1);
    });

    it("requires a session", async () => {
      const scrap = await writeScrap("stays");

      expect((await deleteScrap(scrap.id, { session: null })).status).toBe(401);
      expect((await listScraps()).total).toBe(1);
    });

    it("refuses a request sent from another site", async () => {
      const scrap = await writeScrap("stays");

      const response = await deleteScrap(scrap.id, { origin: "https://evil.example" });

      expect(response.status).toBe(403);
      expect((await listScraps()).total).toBe(1);
    });

    it("answers 404 for a scrap that is already gone or never existed", async () => {
      const scrap = await writeScrap("once");

      await deleteScrap(scrap.id);

      expect((await deleteScrap(scrap.id)).status).toBe(404);
      expect((await deleteScrap("no-such-scrap")).status).toBe(404);
    });

    it("tells browsers on the web app that DELETE is allowed", async () => {
      const response = await app.request(
        "https://api.gitkut.com/api/scraps/some-id",
        {
          method: "OPTIONS",
          headers: {
            origin: "https://gitkut.com",
            "access-control-request-method": "DELETE",
          },
        },
        env,
      );

      expect(response.headers.get("access-control-allow-origin")).toBe(
        "https://gitkut.com",
      );
      expect(response.headers.get("access-control-allow-methods")).toContain("DELETE");
      expect(response.headers.get("access-control-allow-credentials")).toBe("true");
    });
  });

  describe("new scraps", () => {
    it("counts what other people wrote since the owner last looked", async () => {
      await writeScrap("one");
      await writeScrap("two");

      expect(await me(teles)).toMatchObject({ newScraps: 2, scrapsSeenAt: null });
      // The writer's own counter is untouched.
      expect((await me(octo)).newScraps).toBe(0);
    });

    it("does not count what the owner wrote on their own page", async () => {
      await writeScrap("note to self", { session: teles });

      expect((await me(teles)).newScraps).toBe(0);
    });

    it("does not count scraps that were removed", async () => {
      const scrap = await writeScrap("oops");

      await deleteScrap(scrap.id, { session: octo });

      expect((await me(teles)).newScraps).toBe(0);
    });

    it("starts over once the owner opens the scrapbook", async () => {
      await writeScrap("before");
      vi.setSystemTime(NOW + MINUTE);

      const response = await markSeen();
      const seenAt = new Date(NOW + MINUTE).toISOString();

      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await response.json()).toEqual({ ok: true, seenAt });
      expect(await me(teles)).toMatchObject({ newScraps: 0, scrapsSeenAt: seenAt });

      vi.setSystemTime(NOW + 2 * MINUTE);
      await writeScrap("after");

      expect((await me(teles)).newScraps).toBe(1);
      // Nothing is hidden: the earlier scrap is still on the page.
      expect((await listScraps()).total).toBe(2);
    });

    it("only marks the scrapbook of the person who asked", async () => {
      await writeScrap("for teles");

      await markSeen(octo);

      expect((await me(teles)).newScraps).toBe(1);
    });

    it("requires a session and a request from the web app", async () => {
      expect((await markSeen(null)).status).toBe(401);
      expect((await markSeen(teles, "https://evil.example")).status).toBe(403);
      expect((await me(teles)).scrapsSeenAt).toBeNull();
    });
  });
});

describe("friendships", () => {
  type FriendCardBody = {
    username: string;
    name: string;
    avatarUrl: string;
    slug: string | null;
  };
  type App = ReturnType<typeof createProductionApp>["app"];

  const mona: GitHubUser = {
    ...githubUser,
    id: 9919,
    login: "mona",
    name: "Mona Lisa",
    avatar_url: "https://avatars.githubusercontent.com/u/9919?v=4",
    html_url: "https://github.com/mona",
    bio: null,
  };

  let app: App;
  let env: WorkerBindings;
  let teles: string;
  let octo: string;

  beforeEach(async () => {
    stubGitHub();
    ({ app, env } = createProductionApp());
    teles = await signIn(githubUser);
    octo = await signIn(octocat);
  });

  function call(
    method: "GET" | "POST" | "DELETE",
    path: string,
    options: { session?: string | null; origin?: string | null; body?: unknown } = {},
  ) {
    const origin = options.origin === undefined ? "https://gitkut.com" : options.origin;

    return app.request(
      `https://api.gitkut.com${path}`,
      {
        method,
        headers: {
          ...(origin && method !== "GET" ? { origin } : {}),
          ...(options.session ? { cookie: `gitkut_session=${options.session}` } : {}),
          ...(options.body === undefined ? {} : { "content-type": "application/json" }),
        },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      },
      env,
    );
  }

  async function relation(session: string, slug: string) {
    const response = await call("GET", `/api/profiles/${slug}/friendship`, { session });

    expect(response.status).toBe(200);

    return (await response.json()) as {
      relation: string;
      since: string | null;
      inCommon: { total: number; friends: FriendCardBody[] };
    };
  }

  const ask = (session: string, slug: string) =>
    call("POST", `/api/profiles/${slug}/friendship`, { session });
  const undo = (session: string, slug: string) =>
    call("DELETE", `/api/profiles/${slug}/friendship`, { session });

  async function befriend(a: string, aSlug: string, b: string, bSlug: string) {
    expect((await ask(a, bSlug)).status).toBe(201);
    expect((await ask(b, aSlug)).status).toBe(200);
  }

  async function me(session: string) {
    return (await (await call("GET", "/api/me", { session })).json()) as {
      friendRequests: number;
      whoCanWrite: string;
    };
  }

  function rowCount(table: string): Promise<number> {
    return database.db
      .prepare(`SELECT COUNT(*) AS total FROM ${table}`)
      .first<{ total: number }>()
      .then((row) => row?.total ?? 0);
  }

  describe("asking and answering", () => {
    it("keeps a request ignored when it is cancelled and sent again", async () => {
      await ask(teles, "octocat");
      // Octocat ignores it; Teles, none the wiser, cancels and asks again.
      await undo(octo, "teles");
      await undo(teles, "octocat");

      const again = await ask(teles, "octocat");

      expect(again.status).toBe(201);
      expect(await again.json()).toEqual({ relation: "sent", since: null });
      expect((await relation(teles, "octocat")).relation).toBe("sent");
      expect((await relation(octo, "teles")).relation).toBe("none");
      expect((await me(octo)).friendRequests).toBe(0);
    });

    it("lets whoever ignored a request change their mind", async () => {
      await ask(teles, "octocat");
      await undo(octo, "teles");
      await undo(teles, "octocat");

      // Octocat asks, and takes it back: having ignored Teles is forgotten.
      expect((await ask(octo, "teles")).status).toBe(201);
      expect((await me(teles)).friendRequests).toBe(1);
      await undo(octo, "teles");
      await ask(teles, "octocat");

      expect((await me(octo)).friendRequests).toBe(1);
      expect(await rowCount("refusals")).toBe(0);
    });

    it("makes friends of the two when the one who ignored asks", async () => {
      await ask(teles, "octocat");
      await undo(octo, "teles");

      expect((await ask(octo, "teles")).status).toBe(200);
      expect((await relation(teles, "octocat")).relation).toBe("friends");
      expect(await rowCount("refusals")).toBe(0);
    });

    it("starts with nothing between two people", async () => {
      expect(await relation(teles, "octocat")).toEqual({
        relation: "none",
        since: null,
        inCommon: { total: 0, friends: [] },
        compliments: null,
      });
    });

    it("says when the profile is the viewer's own", async () => {
      expect((await relation(teles, "teles")).relation).toBe("self");
    });

    it("sends a request that the other person sees as received", async () => {
      const response = await ask(octo, "teles");

      expect(response.status).toBe(201);
      expect(await response.json()).toEqual({ relation: "sent", since: null });
      expect((await relation(octo, "teles")).relation).toBe("sent");
      expect((await relation(teles, "octocat")).relation).toBe("received");
      expect((await me(teles)).friendRequests).toBe(1);
      expect((await me(octo)).friendRequests).toBe(0);
    });

    it("does not send the same request twice", async () => {
      await ask(octo, "teles");

      const again = await ask(octo, "teles");

      expect(again.status).toBe(200);
      expect(await again.json()).toEqual({ relation: "sent", since: null });
      expect(await rowCount("friendships")).toBe(1);
      expect(await rowCount("friend_request_log")).toBe(1);
    });

    it("makes two people friends when the second one asks back", async () => {
      await ask(octo, "teles");

      const response = await ask(teles, "octocat");
      const since = new Date(NOW).toISOString();

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ relation: "friends", since });
      expect(await relation(teles, "octocat")).toMatchObject({
        relation: "friends",
        since,
      });
      expect(await relation(octo, "teles")).toMatchObject({
        relation: "friends",
        since,
      });
      expect((await me(teles)).friendRequests).toBe(0);
    });

    it("ignores a request without telling the person who sent it", async () => {
      await ask(octo, "teles");

      const response = await undo(teles, "octocat");

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ relation: "none" });
      expect((await relation(teles, "octocat")).relation).toBe("none");
      expect((await relation(octo, "teles")).relation).toBe("sent");
      expect((await me(teles)).friendRequests).toBe(0);

      const list = await call("GET", "/api/friends/requests", { session: teles });

      expect(await list.json()).toEqual({ requests: [] });
    });

    it("lets someone who ignored a request accept it later by asking", async () => {
      await ask(octo, "teles");
      await undo(teles, "octocat");

      const response = await ask(teles, "octocat");

      expect(await response.json()).toMatchObject({ relation: "friends" });
      expect((await relation(octo, "teles")).relation).toBe("friends");
    });

    it("lets the person who asked cancel the request", async () => {
      await ask(octo, "teles");

      await undo(octo, "teles");

      expect((await relation(octo, "teles")).relation).toBe("none");
      expect((await relation(teles, "octocat")).relation).toBe("none");
      expect((await me(teles)).friendRequests).toBe(0);
      expect(await rowCount("friendships")).toBe(0);
    });

    it("lets either friend end the friendship", async () => {
      await befriend(octo, "octocat", teles, "teles");

      await undo(teles, "octocat");

      expect((await relation(octo, "teles")).relation).toBe("none");
      expect((await relation(teles, "octocat")).relation).toBe("none");
    });

    it("refuses a friendship with oneself", async () => {
      const asked = await ask(teles, "teles");
      const undone = await undo(teles, "teles");

      expect(asked.status).toBe(400);
      expect(await asked.json()).toMatchObject({ code: "self" });
      expect(undone.status).toBe(400);
      expect(await rowCount("friendships")).toBe(0);
    });

    it("returns 404 for a profile that does not exist", async () => {
      expect((await ask(teles, "nobody")).status).toBe(404);
      expect((await undo(teles, "nobody")).status).toBe(404);
      expect(
        (await call("GET", "/api/profiles/nobody/friendship", { session: teles }))
          .status,
      ).toBe(404);
    });

    it("requires a session", async () => {
      expect((await call("POST", "/api/profiles/teles/friendship")).status).toBe(401);
      expect((await call("DELETE", "/api/profiles/teles/friendship")).status).toBe(401);
      expect((await call("GET", "/api/profiles/teles/friendship")).status).toBe(401);
      expect(await rowCount("friendships")).toBe(0);
    });

    it.each([
      ["another site", "https://evil.example"],
      ["no origin at all", null],
    ])("refuses a change sent from %s", async (_name, origin) => {
      await ask(octo, "teles");

      const asked = await call("POST", "/api/profiles/hubot/friendship", {
        session: teles,
        origin,
      });
      const undone = await call("DELETE", "/api/profiles/octocat/friendship", {
        session: teles,
        origin,
      });

      expect(asked.status).toBe(403);
      expect(undone.status).toBe(403);
      expect((await relation(teles, "octocat")).relation).toBe("received");
    });

    it("is never stored by a cache", async () => {
      const response = await call("GET", "/api/profiles/octocat/friendship", {
        session: teles,
      });

      expect(response.headers.get("cache-control")).toBe("no-store");
    });
  });

  describe("daily limit", () => {
    async function fillLog(user: GitHubUser, count: number, oldestAgoMs: number) {
      await database.db.batch(
        Array.from({ length: count }, (_, index) =>
          database.db
            .prepare(
              "INSERT INTO friend_request_log (user_id, created_at) VALUES (?1, ?2)",
            )
            .bind(
              getGitkutUserId(user.id),
              new Date(NOW - oldestAgoMs + index * 1000).toISOString(),
            ),
        ),
      );
    }

    it("stops new requests after 50 in a day, cancelled ones included", async () => {
      await fillLog(octocat, 50, 23 * 60 * MINUTE);

      const response = await ask(octo, "teles");

      expect(response.status).toBe(429);
      expect(response.headers.get("retry-after")).toBe("3600");
      expect(await response.json()).toMatchObject({ code: "rate_limited" });
      expect(await rowCount("friendships")).toBe(0);
    });

    it("does not let requests racing each other slip past the daily limit", async () => {
      await fillLog(octocat, FRIEND_REQUESTS_PER_DAY - 1, 23 * 60 * MINUTE);

      const attempts = await Promise.all(
        Array.from({ length: 5 }, () => ask(octo, "teles")),
      );
      const sent = attempts.filter((response) => response.status === 201);

      expect(sent).toHaveLength(1);
      expect(await rowCount("friend_request_log")).toBe(FRIEND_REQUESTS_PER_DAY);
    });

    it("forgets requests older than a day", async () => {
      await fillLog(octocat, 50, DAY + MINUTE);

      expect((await ask(octo, "teles")).status).toBe(201);
    });

    it("still lets someone accept a request while at the limit", async () => {
      await ask(teles, "octocat");
      await fillLog(octocat, 50, 60 * MINUTE);

      const response = await ask(octo, "teles");

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ relation: "friends" });
    });
  });

  describe("lists", () => {
    let hub: string;
    let monaSession: string;

    beforeEach(async () => {
      hub = await signIn(hubot);
      monaSession = await signIn(mona);
    });

    it("shows anyone a person's friends, A to Z", async () => {
      await befriend(teles, "teles", octo, "octocat");
      await befriend(teles, "teles", hub, "hubot");
      await befriend(teles, "teles", monaSession, "mona");

      const response = await call("GET", "/api/profiles/teles/friends");

      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBeNull();
      expect(await response.json()).toEqual({
        friends: [
          {
            username: "hubot",
            name: "Hubot",
            avatarUrl: hubot.avatar_url,
            slug: "hubot",
          },
          {
            username: "mona",
            name: "Mona Lisa",
            avatarUrl: mona.avatar_url,
            slug: "mona",
          },
          {
            username: "octocat",
            name: "The Octocat",
            avatarUrl: octocat.avatar_url,
            slug: "octocat",
          },
        ],
        page: 1,
        pageSize: 24,
        total: 3,
      });
    });

    it("does not list pending or ignored requests as friends", async () => {
      await ask(octo, "teles");
      await ask(hub, "teles");
      await undo(teles, "hubot");

      const body = (await (
        await call("GET", "/api/profiles/teles/friends")
      ).json()) as {
        total: number;
      };

      expect(body.total).toBe(0);
    });

    it("splits the list into pages", async () => {
      await befriend(teles, "teles", octo, "octocat");
      await befriend(teles, "teles", hub, "hubot");
      await befriend(teles, "teles", monaSession, "mona");

      const first = (await (
        await call("GET", "/api/profiles/teles/friends?limit=2")
      ).json()) as { friends: FriendCardBody[]; total: number; pageSize: number };
      const second = (await (
        await call("GET", "/api/profiles/teles/friends?limit=2&page=2")
      ).json()) as { friends: FriendCardBody[] };

      expect(first.pageSize).toBe(2);
      expect(first.total).toBe(3);
      expect(first.friends.map((friend) => friend.username)).toEqual(["hubot", "mona"]);
      expect(second.friends.map((friend) => friend.username)).toEqual(["octocat"]);
    });

    it("leaves friends with a private profile out of public lists, but not out of one's own", async () => {
      await befriend(teles, "teles", octo, "octocat");
      await befriend(teles, "teles", hub, "hubot");
      await database.db
        .prepare("UPDATE profiles SET is_public = 0 WHERE user_id = ?1")
        .bind(getGitkutUserId(hubot.id))
        .run();

      const publicList = (await (
        await call("GET", "/api/profiles/teles/friends")
      ).json()) as { friends: FriendCardBody[]; total: number };
      const ownResponse = await call("GET", "/api/friends", { session: teles });
      const ownList = (await ownResponse.json()) as {
        friends: FriendCardBody[];
        total: number;
      };

      expect(publicList.total).toBe(1);
      expect(publicList.friends.map((friend) => friend.username)).toEqual(["octocat"]);
      expect(ownResponse.headers.get("cache-control")).toBe("no-store");
      expect(ownList.total).toBe(2);
      expect(ownList.friends).toContainEqual(
        expect.objectContaining({ username: "hubot", slug: null }),
      );
    });

    it("requires a session for one's own list", async () => {
      expect((await call("GET", "/api/friends")).status).toBe(401);
      expect((await call("GET", "/api/friends/requests")).status).toBe(401);
    });

    it("shows the friends two people share", async () => {
      await befriend(teles, "teles", octo, "octocat");
      await befriend(teles, "teles", hub, "hubot");
      await befriend(monaSession, "mona", octo, "octocat");

      const seen = await relation(teles, "mona");

      expect(seen.relation).toBe("none");
      expect(seen.inCommon).toEqual({
        total: 1,
        friends: [
          {
            username: "octocat",
            name: "The Octocat",
            avatarUrl: octocat.avatar_url,
            slug: "octocat",
          },
        ],
      });
    });

    it("lists requests waiting for an answer, newest first, with friends in common", async () => {
      await befriend(teles, "teles", octo, "octocat");
      await befriend(monaSession, "mona", octo, "octocat");
      await ask(hub, "teles");
      vi.setSystemTime(NOW + MINUTE);
      await ask(monaSession, "teles");

      const response = await call("GET", "/api/friends/requests", { session: teles });

      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await response.json()).toEqual({
        requests: [
          {
            username: "mona",
            name: "Mona Lisa",
            avatarUrl: mona.avatar_url,
            slug: "mona",
            createdAt: new Date(NOW + MINUTE).toISOString(),
            friendsInCommon: 1,
          },
          {
            username: "hubot",
            name: "Hubot",
            avatarUrl: hubot.avatar_url,
            slug: "hubot",
            createdAt: new Date(NOW).toISOString(),
            friendsInCommon: 0,
          },
        ],
      });
    });

    describe("the requests someone sent", () => {
      async function sent(session: string) {
        const response = await call("GET", "/api/friends/requests/sent", { session });

        return (await response.json()) as {
          requests: { username: string; createdAt: string }[];
          total: number;
        };
      }

      it("lists them newest first, only for the one who sent them", async () => {
        await ask(teles, "octocat");
        vi.setSystemTime(NOW + MINUTE);
        await ask(teles, "hubot");

        const response = await call("GET", "/api/friends/requests/sent", {
          session: teles,
        });

        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(await response.json()).toEqual({
          requests: [
            {
              username: "hubot",
              name: "Hubot",
              avatarUrl: hubot.avatar_url,
              slug: "hubot",
              createdAt: new Date(NOW + MINUTE).toISOString(),
            },
            {
              username: "octocat",
              name: "The Octocat",
              avatarUrl: octocat.avatar_url,
              slug: "octocat",
              createdAt: new Date(NOW).toISOString(),
            },
          ],
          total: 2,
        });
        expect(await sent(octo)).toEqual({ requests: [], total: 0 });
      });

      it("looks exactly the same after the other person ignores it", async () => {
        await ask(teles, "octocat");
        const before = await sent(teles);

        await undo(octo, "teles");

        expect(before.total).toBe(1);
        expect(await sent(teles)).toEqual(before);
      });

      it("drops one that was cancelled or accepted", async () => {
        await ask(teles, "octocat");
        await ask(teles, "hubot");

        await undo(teles, "octocat");
        expect((await sent(teles)).requests.map((one) => one.username)).toEqual([
          "hubot",
        ]);

        await ask(hub, "teles");
        expect(await sent(teles)).toEqual({ requests: [], total: 0 });
      });

      it("requires a session", async () => {
        const response = await call("GET", "/api/friends/requests/sent");

        expect(response.status).toBe(401);
      });
    });

    it("removes everything about an account that is deleted", async () => {
      await befriend(teles, "teles", octo, "octocat");
      await ask(hub, "teles");
      await database.db
        .prepare("DELETE FROM users WHERE id = ?1")
        .bind(getGitkutUserId(octocat.id))
        .run();
      await database.db
        .prepare("DELETE FROM users WHERE id = ?1")
        .bind(getGitkutUserId(hubot.id))
        .run();

      expect(await rowCount("friendships")).toBe(0);
      expect((await me(teles)).friendRequests).toBe(0);
    });
  });

  describe("suggestions", () => {
    function follows(ids: number[]) {
      return () => Response.json(ids.map((id) => ({ id, login: `user${id}` })));
    }

    async function suggestions(session: string = teles) {
      const response = await call("GET", "/api/friends/suggestions", { session });

      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");

      return (await response.json()) as {
        suggestions: (FriendCardBody & { reason: string })[];
        total: number;
        followingNotOnGitkut: number;
        unavailable: boolean;
      };
    }

    it("suggests people on Gitkut who follow or are followed on GitHub, saying why", async () => {
      await signIn(hubot);
      await signIn(mona);
      stubGitHub({
        following: follows([octocat.id, mona.id, 424242]),
        followers: follows([octocat.id, hubot.id]),
      });

      const body = await suggestions();

      expect(body).toEqual({
        suggestions: [
          {
            username: "octocat",
            name: "The Octocat",
            avatarUrl: octocat.avatar_url,
            slug: "octocat",
            reason: "mutual",
          },
          {
            username: "mona",
            name: "Mona Lisa",
            avatarUrl: mona.avatar_url,
            slug: "mona",
            reason: "following",
          },
          {
            username: "hubot",
            name: "Hubot",
            avatarUrl: hubot.avatar_url,
            slug: "hubot",
            reason: "follower",
          },
        ],
        total: 3,
        // teles follows 100 accounts on GitHub; 2 of them are on Gitkut.
        followingNotOnGitkut: 98,
        unavailable: false,
      });
    });

    it("leaves out friends, open requests, private profiles and the user", async () => {
      const hub = await signIn(hubot);
      const monaSession = await signIn(mona);
      await befriend(teles, "teles", octo, "octocat");
      await ask(hub, "teles");
      await ask(teles, "mona");
      await signIn({ ...githubUser, id: 777, login: "shy", name: "Shy" });
      await database.db
        .prepare("UPDATE profiles SET is_public = 0 WHERE user_id = ?1")
        .bind(getGitkutUserId(777))
        .run();
      stubGitHub({
        following: follows([octocat.id, hubot.id, mona.id, 777, githubUser.id]),
      });

      expect((await suggestions()).suggestions).toEqual([]);
      expect(monaSession).toBeTruthy();
    });

    it("reads every page of a long follow list, up to three", async () => {
      const page = (url: URL) => {
        const number = Number(url.searchParams.get("page"));
        const ids = Array.from({ length: 100 }, (_, index) => number * 1000 + index);

        return Response.json(ids.map((id) => ({ id })));
      };
      const fetchMock = stubGitHub({ following: page, followers: follows([]) });

      await suggestions();

      const followingCalls = requestedUrls(fetchMock).filter((url) =>
        url.includes("/following"),
      );

      expect(followingCalls).toHaveLength(3);
      expect(followingCalls[0]).toBe(
        "https://api.github.com/users/teles/following?per_page=100&page=1",
      );
      expect(fetchMock.mock.calls[0]?.[1]?.headers).toMatchObject({
        Authorization: `Basic ${btoa("client-id:client-secret")}`,
      });
    });

    it("keeps the follow lists for an hour", async () => {
      ({ app, env } = createProductionApp({ repoCache: createMemoryCache() }));
      const fetchMock = stubGitHub({ following: follows([octocat.id]) });

      await suggestions();
      vi.setSystemTime(NOW + 59 * MINUTE);
      const cached = await suggestions();

      expect(cached.suggestions.map((person) => person.username)).toEqual(["octocat"]);
      expect(
        requestedUrls(fetchMock).filter((url) => url.includes("/follow")),
      ).toHaveLength(2);

      vi.setSystemTime(NOW + 61 * MINUTE);
      await suggestions();

      expect(
        requestedUrls(fetchMock).filter((url) => url.includes("/follow")),
      ).toHaveLength(4);
    });

    it("says so when GitHub cannot be reached and nothing is cached", async () => {
      stubGitHub({
        following: () => new Response("rate limited", { status: 403 }),
        followers: () => new Response("rate limited", { status: 403 }),
      });

      expect(await suggestions()).toEqual({
        suggestions: [],
        total: 0,
        followingNotOnGitkut: 100,
        unavailable: true,
      });
    });

    it("falls back to the last copy when GitHub fails", async () => {
      ({ app, env } = createProductionApp({ repoCache: createMemoryCache() }));
      stubGitHub({ following: follows([octocat.id]) });
      await suggestions();

      vi.setSystemTime(NOW + 2 * 60 * MINUTE);
      stubGitHub({ following: () => new Response("down", { status: 502 }) });

      const body = await suggestions();

      expect(body.unavailable).toBe(false);
      expect(body.suggestions.map((person) => person.username)).toEqual(["octocat"]);
    });

    it("requires a session", async () => {
      expect((await call("GET", "/api/friends/suggestions")).status).toBe(401);
    });
  });

  describe("scrapbook for friends only", () => {
    const writeScrap = (session: string, slug = "teles") =>
      call("POST", `/api/profiles/${slug}/scraps`, {
        session,
        body: { message: "Oi!" },
      });
    const setPolicy = (session: string | null, whoCanWrite: unknown, origin?: string) =>
      call("POST", "/api/scrapbook/settings", {
        session,
        origin,
        body: { whoCanWrite },
      });

    it("starts open to anyone signed in", async () => {
      const profile = (await (await call("GET", "/api/profiles/teles")).json()) as {
        profile: { whoCanWrite: string };
      };

      expect(profile.profile.whoCanWrite).toBe("anyone");
      expect((await me(teles)).whoCanWrite).toBe("anyone");
      expect((await writeScrap(octo)).status).toBe(201);
    });

    it("lets the owner keep it for friends", async () => {
      const response = await setPolicy(teles, "friends");

      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await response.json()).toEqual({ whoCanWrite: "friends" });

      const profile = (await (await call("GET", "/api/profiles/teles")).json()) as {
        profile: { whoCanWrite: string };
      };

      expect(profile.profile.whoCanWrite).toBe("friends");
      expect((await me(teles)).whoCanWrite).toBe("friends");
    });

    it("refuses scraps from people who are not friends, but not from the owner", async () => {
      await setPolicy(teles, "friends");

      const stranger = await writeScrap(octo);

      expect(stranger.status).toBe(403);
      expect(await stranger.json()).toMatchObject({ code: "friends_only" });
      expect((await writeScrap(teles)).status).toBe(201);
    });

    it("accepts scraps from friends, and refuses them again once the friendship ends", async () => {
      await setPolicy(teles, "friends");
      await ask(octo, "teles");

      expect((await writeScrap(octo)).status).toBe(403);

      await ask(teles, "octocat");

      expect((await writeScrap(octo)).status).toBe(201);

      await undo(octo, "teles");

      expect((await writeScrap(octo)).status).toBe(403);
    });

    it("only changes the scrapbook of the person who asked", async () => {
      await setPolicy(octo, "friends");

      expect((await writeScrap(octo, "teles")).status).toBe(201);
      expect((await writeScrap(teles, "octocat")).status).toBe(403);
    });

    it.each([["everyone"], [""], [null], [true]])(
      "refuses the setting %j",
      async (value) => {
        const response = await setPolicy(teles, value);

        expect(response.status).toBe(400);
        expect(await response.json()).toMatchObject({ code: "invalid_setting" });
        expect((await me(teles)).whoCanWrite).toBe("anyone");
      },
    );

    it("requires a session and a request from the web app", async () => {
      expect((await setPolicy(null, "friends")).status).toBe(401);
      expect((await setPolicy(teles, "friends", "https://evil.example")).status).toBe(
        403,
      );
      expect((await me(teles)).whoCanWrite).toBe("anyone");
    });
  });
});

describe("editing a profile", () => {
  const draft = {
    displayName: "José Teles",
    bio: "Faço coisas para a web.",
    mood: "Debugando com café",
    currentlyHackingOn: "gitkut",
    featuredRepoIds: [] as number[],
  };
  const repo = (id: number, extra = {}) => ({
    ...githubRepo,
    id,
    name: `repo-${id}`,
    full_name: `teles/repo-${id}`,
    html_url: `https://github.com/teles/repo-${id}`,
    ...extra,
  });
  const manyRepos = Array.from({ length: 20 }, (_, index) =>
    repo(index + 1, { stargazers_count: 10 }),
  );

  type PublicProfile = {
    profile: Record<string, unknown>;
    user: Record<string, unknown>;
    repos: { id: number }[];
    featuredRepos: { id: number; name: string }[];
    repoStats: { stars: number; mainLanguage: string | null } | null;
  };

  let teles: string;
  let octo: string;

  beforeEach(async () => {
    teles = await signIn();
    octo = await signIn(octocat);
    stubGitHub({ repos: () => Response.json(manyRepos) });
  });

  function call(
    method: string,
    path: string,
    options: { session?: string | null; body?: unknown; origin?: string } = {},
  ) {
    const { app, env } = createProductionApp();

    return app.request(
      `https://api.gitkut.com${path}`,
      {
        method,
        headers: {
          Origin: options.origin ?? "https://gitkut.com",
          ...(options.session ? { Cookie: `gitkut_session=${options.session}` } : {}),
        },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      },
      env,
    );
  }

  const save = (
    changes: object = {},
    session: string | null = teles,
    origin?: string,
  ) =>
    call("POST", "/api/profile", { session, origin, body: { ...draft, ...changes } });
  const publicProfile = async (slug = "teles") =>
    (await (await call("GET", `/api/profiles/${slug}`)).json()) as PublicProfile;
  const ownProfile = async (session = teles) =>
    (await (await call("GET", "/api/profile", { session })).json()) as {
      displayName: string | null;
      gitkutBio: string | null;
      featuredRepos: { id: number; name: string; url: string }[];
    };

  it("shows everyone what the owner wrote", async () => {
    const response = await save({ bio: "  Linha 1\r\n\r\n\r\n\r\nLinha 2 " });

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");

    const { profile, user } = await publicProfile();

    expect(profile).toMatchObject({
      displayName: "José Teles",
      gitkutBio: "Linha 1\n\nLinha 2",
      mood: "Debugando com café",
      currentlyHackingOn: "gitkut",
    });
    expect(user).toMatchObject({ name: "José Teles", bio: "Linha 1\n\nLinha 2" });
  });

  it("goes back to the GitHub name and bio when those are left empty", async () => {
    await save();
    await save({ displayName: " ", bio: "", mood: "", currentlyHackingOn: "" });

    const { profile, user } = await publicProfile();

    expect(profile).toMatchObject({
      displayName: null,
      gitkutBio: null,
      mood: "",
      currentlyHackingOn: null,
    });
    expect(user).toMatchObject({ name: "Teles", bio: "Software Engineer" });
  });

  it("keeps the edit when GitHub data is synced again", async () => {
    await save();
    await syncGitHubUserWithD1(database.db, githubUser);

    expect((await publicProfile()).profile.displayName).toBe("José Teles");
  });

  it("accepts texts at the limit, counting an emoji as one", async () => {
    expect((await save({ mood: "🎉".repeat(40), bio: "a".repeat(500) })).status).toBe(
      200,
    );
  });

  it.each([
    ["displayName", "a".repeat(61)],
    ["bio", "a".repeat(501)],
    ["mood", "a".repeat(41)],
    ["currentlyHackingOn", "a".repeat(61)],
    ["mood", undefined],
    ["bio", null],
  ])("refuses an invalid %s and changes nothing", async (field, value) => {
    const response = await save({ [field]: value });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: "invalid_profile", field });
    expect((await ownProfile()).displayName).toBe("Teles");
  });

  it("shows the chosen repositories in order, wherever they are in the list", async () => {
    expect((await save({ featuredRepoIds: [18, 3] })).status).toBe(200);

    const profile = await publicProfile();

    expect(profile.featuredRepos.map(({ id }) => id)).toEqual([18, 3]);
    expect(profile.repos).toHaveLength(12);
    expect((await ownProfile()).featuredRepos).toEqual([
      { id: 18, name: "repo-18", url: "https://github.com/teles/repo-18" },
      { id: 3, name: "repo-3", url: "https://github.com/teles/repo-3" },
    ]);

    await save({ featuredRepoIds: [3] });
    expect((await publicProfile()).featuredRepos.map(({ id }) => id)).toEqual([3]);
  });

  it.each([[[999]], [[1, 1]], [[1, 2, 3, 4, 5, 6, 7]], [["1"]], [[-1]], [null]])(
    "refuses the repositories %j",
    async (featuredRepoIds) => {
      const response = await save({ featuredRepoIds });

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ code: "invalid_repos" });
      expect((await ownProfile()).displayName).toBe("Teles");
    },
  );

  it("keeps earlier choices when GitHub is down, but cannot check new ones", async () => {
    await save({ featuredRepoIds: [1, 2] });
    stubGitHub({ repos: () => new Response(null, { status: 503 }) });

    expect((await save({ featuredRepoIds: [2, 1] })).status).toBe(200);

    const response = await save({ featuredRepoIds: [1, 5] });

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ code: "github_unavailable" });
    expect((await ownProfile()).featuredRepos.map(({ id }) => id)).toEqual([2, 1]);
    expect((await publicProfile()).repoStats).toBeNull();
  });

  it("leaves out a chosen repository that is no longer public", async () => {
    await save({ featuredRepoIds: [1, 2] });
    stubGitHub({ repos: () => Response.json([repo(2)]) });

    expect((await publicProfile()).featuredRepos.map(({ id }) => id)).toEqual([2]);
  });

  it("counts the stars of every public repository, across pages", async () => {
    const all = Array.from({ length: 130 }, (_, index) =>
      repo(index + 1, { stargazers_count: 1 }),
    );
    let page = 0;

    stubGitHub({
      repos: () => {
        page += 1;

        return Response.json(all.slice((page - 1) * 100, page * 100));
      },
    });

    expect((await publicProfile()).repoStats).toEqual({
      stars: 130,
      mainLanguage: "TypeScript",
    });
    expect(page).toBe(2);
  });

  it("only changes the profile of the person who asked", async () => {
    await save({}, octo);

    expect((await ownProfile()).displayName).toBe("Teles");
    expect((await ownProfile(octo)).displayName).toBe("José Teles");
  });

  it("requires a session and a request from the web app", async () => {
    expect((await save({}, null)).status).toBe(401);
    expect((await save({}, teles, "https://evil.example")).status).toBe(403);
    expect((await ownProfile()).displayName).toBe("Teles");
  });
});

describe("the image of a shared profile", () => {
  const cards: ProfileCard[] = [];
  let teles: string;

  beforeEach(async () => {
    cards.length = 0;
    teles = await signIn();
    stubGitHub();
  });

  function call(
    path: string,
    options: {
      cache?: RepoCacheStore;
      session?: string;
      body?: unknown;
      origin?: string;
    } = {},
  ) {
    const env = createEnv();
    const app = createApp(configFromRecord(env), {
      repoCache: options.cache ?? null,
      renderCard: async (card) => {
        cards.push(card);

        return new TextEncoder().encode(`image ${cards.length}`);
      },
      fontMetrics: () => ({
        has: () => true,
        width: (text, size) => text.length * size * 0.5,
      }),
    });

    return app.request(
      `https://api.gitkut.com${path}`,
      {
        method: options.body === undefined ? "GET" : "POST",
        headers: {
          Origin: options.origin ?? "https://gitkut.com",
          ...(options.session ? { Cookie: `gitkut_session=${options.session}` } : {}),
        },
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
      },
      env,
    );
  }

  const setLanguage = (locale: unknown, session?: string, origin?: string) =>
    call("/api/profile/language", { session, origin, body: { locale } });

  it("says what the profile says, in the owner's language", async () => {
    await setLanguage("pt-BR", teles);
    await call("/api/profile", {
      session: teles,
      body: {
        displayName: "José",
        bio: "",
        mood: "No embalo",
        currentlyHackingOn: "",
        featuredRepoIds: [1],
      },
    });

    const response = await call("/api/profiles/teles/card.png?v=1");

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("cache-control")).toBe("public, max-age=3600");
    expect(cards).toEqual([
      {
        slug: "teles",
        username: "teles",
        name: "José",
        mood: "No embalo",
        repos: ["awesome-seo"],
        since: "2011",
        locale: "pt-BR",
        avatarUrl: githubUser.avatar_url,
      },
    ]);
  });

  it("asks for a short cache when the photo did not make it in time", async () => {
    const env = createEnv();
    const app = createApp(configFromRecord(env), {
      repoCache: null,
      renderCard: async () => ({
        image: new TextEncoder().encode("no photo"),
        complete: false,
      }),
      fontMetrics: () => ({
        has: () => true,
        width: (text, size) => text.length * size * 0.5,
      }),
    });

    const response = await app.request(
      "https://api.gitkut.com/api/profiles/teles/card.png",
      { headers: { Origin: "https://gitkut.com" } },
      env,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("public, max-age=300");
  });

  it("gives the card badge a short cache when the photo is missing", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 404 })),
    );
    const env = createEnv();
    const app = createApp(configFromRecord(env), {
      repoCache: null,
      fontMetrics: () => ({
        has: () => true,
        width: (text, size) => text.length * size * 0.5,
      }),
    });

    const response = await app.request(
      "https://api.gitkut.com/api/profiles/teles/badge-card.svg",
      {},
      env,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("public, max-age=300");
  });

  it("is drawn once, whatever the address says, until the profile changes", async () => {
    const cache = createMemoryCache();
    const image = async (query: string) =>
      (await call(`/api/profiles/teles/card.png${query}`, { cache })).text();

    expect(await image("")).toBe("image 1");
    expect(await image("?v=2")).toBe("image 1");

    await setLanguage("pt-BR", teles);

    expect(await image("?v=2")).toBe("image 2");
  });

  it("has another image for the invite, with only who invites", async () => {
    await setLanguage("pt-BR", teles);
    const cache = createMemoryCache();
    const card = await call("/api/profiles/teles/card.png", { cache });
    const invite = await call("/api/profiles/teles/invite.png?v=1", { cache });

    expect(invite.headers.get("content-type")).toBe("image/png");
    expect(await invite.text()).not.toBe(await card.text());
    expect(cards).toHaveLength(2);
    expect(cards[1]).toMatchObject({
      username: "teles",
      locale: "pt-BR",
      invite: true,
      mood: "",
      repos: [],
    });
  });

  it("also comes as two badges for a README", async () => {
    await setLanguage("pt-BR", teles);

    for (const [file, text] of [
      ["badge.svg", ">deixe um recado<"],
      ["badge-card.svg", ">Deixe um recado em gitkut.com/teles<"],
    ]) {
      const response = await call(`/api/profiles/teles/${file}`);

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("image/svg+xml");
      expect(response.headers.get("cache-control")).toBe("public, max-age=3600");
      expect(await response.text()).toContain(text);
    }
  });

  it("draws a badge in the language its address asks for", async () => {
    const cache = createMemoryCache();
    const badge = async (path: string) =>
      (await call(`/api/profiles/teles/${path}`, { cache })).text();

    await setLanguage("pt-BR", teles);

    expect(await badge("badge.svg?lang=en")).toContain(">leave me a scrap<");
    expect(await badge("badge-card.svg?lang=en")).toContain(">Leave me a scrap at");
    expect(await badge("badge-card.svg?lang=pt-BR")).toContain(">Deixe um recado em");
    expect(await badge("badge.svg?lang=fr")).toContain(">deixe um recado<");
  });

  it("does not exist for a private or unknown profile", async () => {
    await database.db.prepare("UPDATE profiles SET is_public = 0").run();

    expect((await call("/api/profiles/teles/badge.svg")).status).toBe(404);
    expect((await call("/api/profiles/teles/badge-card.svg")).status).toBe(404);
    expect((await call("/api/profiles/teles/card.png")).status).toBe(404);
    expect((await call("/api/profiles/nobody/card.png")).status).toBe(404);
    expect((await call("/api/profiles/teles/invite.png")).status).toBe(404);
    expect(cards).toEqual([]);
  });

  it("remembers the language of the person who asked", async () => {
    const response = await setLanguage("pt-BR", teles);

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await (await call("/api/me", { session: teles })).json()).toMatchObject({
      locale: "pt-BR",
    });
  });

  it("refuses other languages, other sites and signed-out visitors", async () => {
    expect((await setLanguage("fr", teles)).status).toBe(400);
    expect((await setLanguage("en")).status).toBe(401);
    expect((await setLanguage("en", teles, "https://evil.example")).status).toBe(403);
    expect(await (await call("/api/me", { session: teles })).json()).toMatchObject({
      locale: null,
    });
  });
});

describe("GET /auth/github", () => {
  function start(headers: Record<string, string>, query = "") {
    const { app, env } = createProductionApp();

    return app.request(`https://api.gitkut.com/auth/github${query}`, { headers }, env);
  }

  it.each(["cross-site", "none"])(
    "sends a visit that started elsewhere (%s) to a page of ours first",
    async (site) => {
      const plain = await start({ "sec-fetch-site": site });
      const invited = await start({ "sec-fetch-site": site }, "?invite=teles");

      expect(plain.headers.get("location")).toBe("https://gitkut.com/");
      expect(invited.headers.get("location")).toBe("https://gitkut.com/invite/teles");
      expect(plain.headers.getSetCookie()).toEqual([]);
      expect(invited.headers.getSetCookie()).toEqual([]);
    },
  );

  it("goes to GitHub from a click on one of our pages, keeping the invite", async () => {
    const response = await start({ "sec-fetch-site": "same-site" }, "?invite=teles");

    expect(new URL(response.headers.get("location") ?? "").origin).toBe(
      "https://github.com",
    );
    expect(cookiesNamed(response, "gitkut_oauth_state")).toHaveLength(1);
    expect(cookiesNamed(response, "gitkut_invite")[0]).toContain(
      "gitkut_invite=teles;",
    );
  });

  it("lets a browser that says nothing sign in, without the invite", async () => {
    const response = await start({}, "?invite=teles");

    expect(new URL(response.headers.get("location") ?? "").origin).toBe(
      "https://github.com",
    );
    expect(cookiesNamed(response, "gitkut_oauth_state")).toHaveLength(1);
    expect(cookiesNamed(response, "gitkut_invite")).toEqual(
      expiredCookies(response, "gitkut_invite"),
    );
  });

  it("goes by the Referer when that is all the browser sends", async () => {
    const ours = await start(
      { referer: "https://gitkut.com/invite/teles" },
      "?invite=teles",
    );
    const theirs = await start({ referer: "https://evil.example/" }, "?invite=teles");

    expect(cookiesNamed(ours, "gitkut_invite")[0]).toContain("gitkut_invite=teles;");
    expect(theirs.headers.get("location")).toBe("https://gitkut.com/invite/teles");
  });

  it("only ever sends people to GitHub or to Gitkut", async () => {
    const response = await start(
      { "sec-fetch-site": "cross-site" },
      "?invite=//evil.example/%2e%2e",
    );

    expect(response.headers.get("location")).toMatch(
      /^https:\/\/gitkut\.com\/invite\/[a-z0-9-]+$/,
    );
  });
});

describe("a GitHub username that changed hands", () => {
  // Octocat joined Gitkut as "teles", then renamed the account on GitHub, where
  // "teles" now belongs to someone else. Our copy still says "teles".
  const formerHolder: GitHubUser = {
    ...octocat,
    login: "teles",
    html_url: "https://github.com/teles",
  };
  const DAYS_AGO = new Date(NOW - 2 * DAY).toISOString();

  /** GitHub as it is now: who answers by id, and who holds each username. */
  function stubGitHubNow(accounts: GitHubUser[], signedIn: GitHubUser = githubUser) {
    const fetchMock = vi.fn(async (input: string, _init?: FetchInit) => {
      const url = new URL(input);
      const byId = /^\/user\/(\d+)$/.exec(url.pathname);
      const byName = /^\/users\/([^/]+)$/.exec(url.pathname);

      if (url.pathname === "/login/oauth/access_token") {
        return Response.json({ access_token: GITHUB_TOKEN });
      }

      if (url.pathname.startsWith("/applications/")) {
        return new Response(null, { status: 204 });
      }

      if (url.pathname === "/user") {
        return Response.json(signedIn);
      }

      if (byId || byName) {
        const account = accounts.find((one) =>
          byId ? String(one.id) === byId[1] : one.login === byName?.[1],
        );

        return account ? Response.json(account) : new Response(null, { status: 404 });
      }

      if (url.pathname.endsWith("/repos")) {
        return Response.json([]);
      }

      // No README anywhere: what matters is under whose name it was asked.
      return new Response(null, { status: 404 });
    });

    vi.stubGlobal("fetch", fetchMock);

    return fetchMock;
  }

  async function people() {
    const { results } = await database.db
      .prepare(
        `SELECT users.github_id AS id, users.username, profiles.slug
        FROM users INNER JOIN profiles ON profiles.user_id = users.id
        ORDER BY users.github_id`,
      )
      .all();

    return results;
  }

  function signInThroughGitHub() {
    const { app, env } = createProductionApp();

    return app.request(
      "https://api.gitkut.com/auth/github/callback?code=the-code&state=the-state",
      { headers: { cookie: "gitkut_oauth_state=the-state" } },
      env,
    );
  }

  function age(githubId: number) {
    return database.db
      .prepare("UPDATE users SET updated_at = ?1 WHERE github_id = ?2")
      .bind(DAYS_AGO, githubId)
      .run();
  }

  beforeEach(async () => {
    await syncGitHubUserWithD1(database.db, formerHolder);
  });

  it("lets the new holder sign in, and renews whoever had the name before", async () => {
    stubGitHubNow([octocat, githubUser]);

    const response = await signInThroughGitHub();

    expect(response.headers.get("location")).toBe("https://gitkut.com/profile/welcome");
    // Each keeps their own page: the address of the first one does not move.
    expect(await people()).toEqual([
      { id: 583231, username: "octocat", slug: "teles" },
      { id: 762639, username: "teles", slug: "teles-2" },
    ]);
  });

  it("takes the name from an account GitHub no longer shows", async () => {
    stubGitHubNow([githubUser]);

    const response = await signInThroughGitHub();

    expect(response.headers.get("location")).toBe("https://gitkut.com/profile/welcome");
    expect(await people()).toEqual([
      { id: 583231, username: "-583231", slug: "teles" },
      { id: 762639, username: "teles", slug: "teles-2" },
    ]);
  });

  it("checks a page nobody signed in to for a day before reading a README", async () => {
    await age(583231);

    const fetchMock = stubGitHubNow([octocat, githubUser]);
    const { app, env } = createProductionApp();
    const read = () =>
      app.request("https://api.gitkut.com/api/profiles/teles/readme", {}, env);

    expect(await (await read()).json()).toEqual({ readme: null });
    // Asked under the name the account has now, not the one it had.
    expect(requestedUrls(fetchMock)).toEqual([
      "https://api.github.com/user/583231",
      "https://api.github.com/repos/octocat/.gitkut/readme",
    ]);

    // Once checked, the next visit does not ask who they are again.
    await read();
    expect(
      requestedUrls(fetchMock).filter((url) => url.endsWith("/user/583231")),
    ).toHaveLength(1);
  });

  it("reads nothing under a name that now belongs to someone else", async () => {
    await age(583231);

    // GitHub no longer shows the account, and "teles" is another person there.
    const fetchMock = stubGitHubNow([githubUser]);
    const { app, env } = createProductionApp();
    const response = await app.request(
      "https://api.gitkut.com/api/profiles/teles/readme",
      {},
      env,
    );

    expect(await response.json()).toEqual({ readme: null });
    expect(requestedUrls(fetchMock).some((url) => url.includes("/repos/"))).toBe(false);
    expect(await people()).toEqual([
      { id: 583231, username: "-583231", slug: "teles" },
    ]);
  });

  it("leaves a page alone when its account is gone and nobody took the name", async () => {
    await age(583231);

    const fetchMock = stubGitHubNow([]);
    const { app, env } = createProductionApp();
    const read = () =>
      app.request("https://api.gitkut.com/api/profiles/teles", {}, env);

    expect(
      ((await (await read()).json()) as { user: { username: string } }).user,
    ).toMatchObject({ username: "teles" });

    const asked = fetchMock.mock.calls.length;

    // It was checked: tomorrow is soon enough to ask again.
    await read();
    expect(
      requestedUrls(fetchMock)
        .slice(asked)
        .filter((url) => !url.endsWith("/repos") && !url.includes("/repos?")),
    ).toEqual([]);
  });

  it("renews the earlier holder when a member takes over their old name", async () => {
    // Teles renamed to "octocat", a name still on the copy of someone who has
    // since become "mona-lisa".
    await database.reset();
    await syncGitHubUserWithD1(database.db, octocat);

    const sessionId = await signIn(githubUser);

    await age(762639);
    stubGitHubNow([
      { ...octocat, login: "mona-lisa" },
      { ...githubUser, login: "octocat" },
    ]);

    const { app, env } = createProductionApp();
    const response = await app.request(
      "https://api.gitkut.com/api/me",
      { headers: { cookie: `gitkut_session=${sessionId}` } },
      env,
    );

    expect(await response.json()).toMatchObject({ username: "octocat", slug: "teles" });
    expect(await people()).toEqual([
      { id: 583231, username: "mona-lisa", slug: "octocat" },
      { id: 762639, username: "octocat", slug: "teles" },
    ]);
  });
});
