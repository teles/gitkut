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
