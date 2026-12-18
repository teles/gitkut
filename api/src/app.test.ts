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
