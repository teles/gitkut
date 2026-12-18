import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "./app";
import { configFromRecord, type WorkerBindings } from "./config";

const profileRow = {
  user_id: "github:762639",
  github_id: 762639,
  username: "teles",
  name: "Teles",
  avatar_url: "https://avatars.githubusercontent.com/u/762639?v=4",
  github_url: "https://github.com/teles",
  github_bio: "Software Engineer",
  company: null,
  blog: null,
  location: null,
  public_repos: 123,
  followers: 205,
  following: 100,
  github_created_at: "2011-05-04T19:38:47Z",
  slug: "teles",
  display_name: "Teles",
  gitkut_bio: null,
  mood: "Hacking",
  currently_hacking_on: null,
  theme: "classic-blue",
  is_public: 1,
  profile_created_at: "2026-05-11T22:54:13.116Z",
  profile_updated_at: "2026-05-11T22:54:13.116Z",
  last_login_at: null,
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

function createEnv(row: typeof profileRow | null): WorkerBindings {
  const DB = {
    prepare: () => ({ bind: () => ({ first: async () => row }) }),
  } as unknown as D1Database;

  return {
    DB,
    GITHUB_CLIENT_ID: "client-id",
    GITHUB_CLIENT_SECRET: "client-secret",
    FRONTEND_URL: "https://gitkut.com",
  };
}

function requestProfile(env: WorkerBindings, slug = "teles") {
  const app = createApp(configFromRecord(env), { repoCache: null });

  return app.request(`https://api.gitkut.com/api/profiles/${slug}`, {}, env);
}

describe("GET /api/profiles/:slug", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("returns the public profile with its recent repos", async () => {
    const fetchMock = vi.fn(
      async (_url: string, _init?: { headers?: Record<string, string> }) =>
        Response.json([githubRepo]),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await requestProfile(createEnv(profileRow));
    const body = (await response.json()) as {
      profile: { slug: string };
      user: { username: string };
      repos: unknown[];
    };

    expect(response.status).toBe(200);
    expect(body.profile.slug).toBe("teles");
    expect(body.user.username).toBe("teles");
    expect(body.repos).toEqual([
      {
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
      },
    ]);
    expect(fetchMock.mock.calls[0]?.[1]?.headers?.Authorization).toBe(
      `Basic ${btoa("client-id:client-secret")}`,
    );
  });

  it("still returns the profile when GitHub rate limits the repo request", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ message: "API rate limit exceeded" }), {
            status: 403,
            headers: { "x-ratelimit-remaining": "0" },
          }),
      ),
    );

    const response = await requestProfile(createEnv(profileRow));
    const body = (await response.json()) as {
      user: { username: string };
      repos: unknown[];
    };

    expect(response.status).toBe(200);
    expect(body.user.username).toBe("teles");
    expect(body.repos).toEqual([]);
  });

  it("returns 404 for a profile that does not exist", async () => {
    const fetchMock = vi.fn(async () => Response.json([githubRepo]));
    vi.stubGlobal("fetch", fetchMock);

    const response = await requestProfile(createEnv(null), "nobody");

    expect(response.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

function expiredTokenCookies(response: Response) {
  return response.headers
    .getSetCookie()
    .filter(
      (cookie) =>
        cookie.startsWith("gitkut_github_token=;") && cookie.includes("Max-Age=0"),
    );
}

describe("session cookie", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("expires the cookie on the domain it was issued for when logging out", async () => {
    const env = createEnv(null);
    const app = createApp(configFromRecord(env), { repoCache: null });

    const response = await app.request(
      "https://api.gitkut.com/auth/logout",
      { method: "POST" },
      env,
    );
    const expired = expiredTokenCookies(response);

    expect(response.status).toBe(200);
    expect(expired).toHaveLength(2);
    expect(
      expired.filter((cookie) => cookie.includes("Domain=.gitkut.com")),
    ).toHaveLength(1);
    expect(expired.filter((cookie) => !cookie.includes("Domain="))).toHaveLength(1);
    expect(expired.every((cookie) => cookie.includes("Path=/"))).toBe(true);
  });

  it("expires the host-only cookie when logging out of a local setup", async () => {
    const env: WorkerBindings = {};
    const app = createApp(configFromRecord(env), { repoCache: null });

    const response = await app.request(
      "http://localhost:8787/auth/logout",
      { method: "POST" },
      env,
    );
    const expired = expiredTokenCookies(response);

    expect(expired).toHaveLength(1);
    expect(expired[0]).not.toContain("Domain=");
  });

  it.each(["/api/me", "/api/repos", "/api/profile"])(
    "answers 401 and ends the session when GitHub rejects the token on %s",
    async (path) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(
          async () =>
            new Response(JSON.stringify({ message: "Bad credentials" }), {
              status: 401,
            }),
        ),
      );
      const env = createEnv(profileRow);
      const app = createApp(configFromRecord(env), { repoCache: null });

      const response = await app.request(
        `https://api.gitkut.com${path}`,
        {
          headers: {
            cookie: "gitkut_github_token=revoked",
            origin: "https://gitkut.com",
          },
        },
        env,
      );

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: "User is not authenticated." });
      expect(
        expiredTokenCookies(response).some((cookie) =>
          cookie.includes("Domain=.gitkut.com"),
        ),
      ).toBe(true);
      expect(response.headers.get("access-control-allow-origin")).toBe(
        "https://gitkut.com",
      );
      expect(response.headers.get("access-control-allow-credentials")).toBe("true");
    },
  );

  it("keeps answering 500 for other GitHub failures", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("Bad gateway", { status: 502 })),
    );
    const env = createEnv(profileRow);
    const app = createApp(configFromRecord(env), { repoCache: null });

    const response = await app.request(
      "https://api.gitkut.com/api/me",
      { headers: { cookie: "gitkut_github_token=valid" } },
      env,
    );

    expect(response.status).toBe(500);
    expect(expiredTokenCookies(response)).toHaveLength(0);
  });
});

describe("response hardening", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function createProductionApp() {
    const env = createEnv(profileRow);

    return { env, app: createApp(configFromRecord(env), { repoCache: null }) };
  }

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

  it("keeps the security headers on error responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("Bad gateway", { status: 502 })),
    );
    const { app, env } = createProductionApp();

    const response = await app.request(
      "https://api.gitkut.com/api/me",
      { headers: { cookie: "gitkut_github_token=valid" } },
      env,
    );

    expect(response.status).toBe(500);
    expect(response.headers.get("strict-transport-security")).toBe("max-age=31536000");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it.each(["/api/me", "/api/repos", "/api/profile", "/auth/github"])(
    "forbids caching the session-dependent response of %s",
    async (path) => {
      const { app, env } = createProductionApp();

      const response = await app.request(`https://api.gitkut.com${path}`, {}, env);

      expect(response.headers.get("cache-control")).toBe("no-store");
    },
  );

  it("forbids caching the logout response", async () => {
    const { app, env } = createProductionApp();

    const response = await app.request(
      "https://api.gitkut.com/auth/logout",
      { method: "POST" },
      env,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("leaves public responses cacheable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify([githubRepo]), { status: 200 })),
    );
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
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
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
    const { app, env } = createProductionApp();

    const response = await app.request(
      "http://api.gitkut.com/auth/logout",
      { method: "POST" },
      env,
    );

    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe("https://api.gitkut.com/auth/logout");
    expect(expiredTokenCookies(response)).toHaveLength(0);
  });

  it.each(["http://localhost:8787/health", "http://127.0.0.1:8787/health"])(
    "serves %s over plain HTTP in local development",
    async (url) => {
      const env: WorkerBindings = {};
      const app = createApp(configFromRecord(env), { repoCache: null });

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
    const env: WorkerBindings = {};
    const app = createApp(configFromRecord(env), { repoCache: null });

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
