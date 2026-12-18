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
import type { GitHubUser } from "./github";
import type { RepoCacheStore } from "./publicRepos";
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
  company: null,
  blog: null,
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
  } = {},
) {
  const fetchMock = vi.fn(async (url: string, _init?: FetchInit) => {
    if (url === "https://github.com/login/oauth/access_token") {
      return (replies.token ?? (() => Response.json({ access_token: GITHUB_TOKEN })))();
    }

    if (url === "https://api.github.com/user") {
      return (replies.user ?? (() => Response.json(githubUser)))();
    }

    if (url.startsWith("https://api.github.com/user/")) {
      return (replies.userById ?? (() => Response.json(githubUser)))();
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
  await syncGitHubUserWithD1(database.db, user, { login: true });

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
    await syncGitHubUserWithD1(database.db, githubUser, { login: true });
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
    expect(body.user).toEqual(serializedUser);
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

  it("starts a session of our own and sends the visitor to the dashboard", async () => {
    stubGitHub();
    const { app, env } = createProductionApp();

    const response = await requestCallback(app, env);
    const [sessionCookie] = cookiesNamed(response, "gitkut_session");
    const sessionId = sessionCookie?.split(";")[0]?.split("=")[1] ?? "";

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://gitkut.com/dashboard");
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
    expect(await me.json()).toEqual(serializedUser);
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

    expect(response.headers.get("location")).toBe("http://localhost:5173/dashboard");
    expect(sessionCookie).toContain("HttpOnly");
    expect(sessionCookie).not.toContain("Domain=");
    expect(sessionCookie).not.toContain("Secure");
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

    expect(response.status).toBe(400);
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

  it("answers 502 when GitHub does not exchange the code for a token", async () => {
    stubGitHub({ token: () => Response.json({ error: "bad_verification_code" }) });
    const { app, env } = createProductionApp();

    const response = await requestCallback(app, env);

    expect(response.status).toBe(502);
    expect(cookiesNamed(response, "gitkut_session")).toHaveLength(0);
    expect(await sessionCount()).toBe(0);
  });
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
    expect(await response.json()).toEqual(serializedUser);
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

    expect(renewed).toEqual({ ...serializedUser, followers: 300, name: "Teles M." });
    expect(requestedUrls(fetchMock)).toEqual(["https://api.github.com/user/762639"]);
    expect(fetchMock.mock.calls[0]?.[1]?.headers?.Authorization).toBe(
      `Basic ${btoa("client-id:client-secret")}`,
    );

    await request();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not count a background refresh as a sign-in", async () => {
    const sessionId = await signIn();
    stubGitHub();
    const { app, env } = createProductionApp();

    vi.setSystemTime(NOW + 11 * MINUTE);
    await app.request(
      "https://api.gitkut.com/api/me",
      { headers: { cookie: `gitkut_session=${sessionId}` } },
      env,
    );
    const row = await database.db
      .prepare("SELECT updated_at, last_login_at FROM users WHERE github_id = ?1")
      .bind(githubUser.id)
      .first<{ updated_at: string; last_login_at: string }>();

    expect(row?.last_login_at).toBe(new Date(NOW).toISOString());
    expect(row?.updated_at).toBe(new Date(NOW + 11 * MINUTE).toISOString());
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
    expect(await response.json()).toEqual(serializedUser);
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
      "https://api.github.com/users/teles/repos?sort=updated&direction=desc&per_page=12",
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
    await syncGitHubUserWithD1(database.db, githubUser, { login: true });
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
