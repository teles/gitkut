import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadPublicRepos, type RepoCacheStore } from "./publicRepos";

const MINUTE = 60 * 1000;
const NOW = Date.parse("2026-12-18T12:00:00Z");
const CACHE_ORIGIN = "https://api.gitkut.com";

type FetchInit = { headers?: Record<string, string> };

function githubRepo(overrides: Record<string, unknown> = {}) {
  return {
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
    ...overrides,
  };
}

function createMemoryCache() {
  const entries = new Map<string, string>();
  const cache: RepoCacheStore = {
    async match(key) {
      const body = entries.get(key);

      return body === undefined ? undefined : new Response(body);
    },
    async put(key, response) {
      entries.set(key, await response.text());
    },
  };

  return { cache, entries };
}

function stubGitHub(respond: () => Response) {
  const fetchMock = vi.fn(async (_url: string, _init?: FetchInit) => respond());

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

function rateLimited() {
  return new Response(JSON.stringify({ message: "API rate limit exceeded" }), {
    status: 403,
    headers: {
      "x-ratelimit-remaining": "0",
      "x-ratelimit-reset": "1797594662",
    },
  });
}

describe("loadPublicRepos", () => {
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("authenticates as the OAuth app when credentials are configured", async () => {
    const fetchMock = stubGitHub(() => Response.json([githubRepo()]));

    const result = await loadPublicRepos({
      username: "teles",
      cacheOrigin: CACHE_ORIGIN,
      credentials: { clientId: "client-id", clientSecret: "client-secret" },
    });

    expect(result.source).toBe("github");
    expect(result.repos).toHaveLength(1);
    expect(fetchMock.mock.calls[0]?.[0]).toContain("/users/teles/repos?");
    expect(fetchMock.mock.calls[0]?.[1]?.headers?.Authorization).toBe(
      `Basic ${btoa("client-id:client-secret")}`,
    );
  });

  it("stays anonymous when the OAuth app is not configured", async () => {
    const fetchMock = stubGitHub(() => Response.json([githubRepo()]));

    await loadPublicRepos({
      username: "teles",
      cacheOrigin: CACHE_ORIGIN,
      credentials: { clientId: "", clientSecret: "" },
    });

    expect(fetchMock.mock.calls[0]?.[1]?.headers).not.toHaveProperty("Authorization");
  });

  it("serves fresh cached repos without calling GitHub", async () => {
    const { cache } = createMemoryCache();
    const fetchMock = stubGitHub(() => Response.json([githubRepo()]));

    await loadPublicRepos({
      username: "teles",
      cacheOrigin: CACHE_ORIGIN,
      cache,
      now: NOW,
    });
    const second = await loadPublicRepos({
      username: "Teles",
      cacheOrigin: CACHE_ORIGIN,
      cache,
      now: NOW + 9 * MINUTE,
    });

    expect(second.source).toBe("cache");
    expect(second.repos[0]?.name).toBe("awesome-seo");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refreshes the cache once it is older than ten minutes", async () => {
    const { cache } = createMemoryCache();
    let name = "awesome-seo";
    const fetchMock = stubGitHub(() => Response.json([githubRepo({ name })]));

    await loadPublicRepos({
      username: "teles",
      cacheOrigin: CACHE_ORIGIN,
      cache,
      now: NOW,
    });
    name = "gitkut";
    const refreshed = await loadPublicRepos({
      username: "teles",
      cacheOrigin: CACHE_ORIGIN,
      cache,
      now: NOW + 11 * MINUTE,
    });
    const afterRefresh = await loadPublicRepos({
      username: "teles",
      cacheOrigin: CACHE_ORIGIN,
      cache,
      now: NOW + 12 * MINUTE,
    });

    expect(refreshed.source).toBe("github");
    expect(refreshed.repos[0]?.name).toBe("gitkut");
    expect(afterRefresh.source).toBe("cache");
    expect(afterRefresh.repos[0]?.name).toBe("gitkut");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("serves an old copy at once when it can renew it after the response", async () => {
    const { cache } = createMemoryCache();
    let respond = () => Response.json([githubRepo()]);

    stubGitHub(() => respond());
    const tasks: Promise<unknown>[] = [];
    const load = (minutes: number) =>
      loadPublicRepos({
        username: "teles",
        cacheOrigin: CACHE_ORIGIN,
        cache,
        now: NOW + minutes * MINUTE,
        afterResponse: (task) => void tasks.push(task),
      });

    // Nothing to serve yet, so the first visit waits.
    expect((await load(0)).source).toBe("github");
    expect(tasks).toHaveLength(0);

    respond = () => Response.json([githubRepo({ name: "gitkut" })]);
    const old = await load(11);

    expect(old.source).toBe("stale-cache");
    expect(old.repos[0]?.name).toBe("awesome-seo");

    await Promise.all(tasks);
    const renewed = await load(12);

    expect(renewed.source).toBe("cache");
    expect(renewed.repos[0]?.name).toBe("gitkut");

    // A failure after the response is logged, and keeps what there was.
    respond = rateLimited;
    await load(30);
    await expect(Promise.all(tasks)).resolves.toHaveLength(2);
    expect((await load(31)).repos[0]?.name).toBe("gitkut");
  });

  it("falls back to the last cached copy when GitHub rate limits the request", async () => {
    const { cache } = createMemoryCache();
    let respond = () => Response.json([githubRepo()]);
    stubGitHub(() => respond());

    await loadPublicRepos({
      username: "teles",
      cacheOrigin: CACHE_ORIGIN,
      cache,
      now: NOW,
    });
    respond = rateLimited;
    const result = await loadPublicRepos({
      username: "teles",
      cacheOrigin: CACHE_ORIGIN,
      cache,
      now: NOW + 30 * MINUTE,
    });

    expect(result.source).toBe("stale-cache");
    expect(result.repos[0]?.name).toBe("awesome-seo");
    expect(consoleError).toHaveBeenCalledWith(
      "Failed to load public repos from GitHub.",
      expect.objectContaining({
        status: 403,
        rateLimitRemaining: "0",
        fallback: "stale-cache",
      }),
    );
  });

  it("returns an empty list instead of throwing when nothing is cached", async () => {
    stubGitHub(rateLimited);

    const result = await loadPublicRepos({
      username: "teles",
      cacheOrigin: CACHE_ORIGIN,
      cache: createMemoryCache().cache,
      now: NOW,
    });

    expect(result).toEqual({ repos: [], source: "unavailable" });
  });

  it("survives a network failure and a broken cache", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );
    const brokenCache: RepoCacheStore = {
      async match() {
        throw new Error("cache unavailable");
      },
      async put() {
        throw new Error("cache unavailable");
      },
    };

    const result = await loadPublicRepos({
      username: "teles",
      cacheOrigin: CACHE_ORIGIN,
      cache: brokenCache,
      now: NOW,
    });

    expect(result).toEqual({ repos: [], source: "unavailable" });
  });

  it("caches only the repository fields the API serves", async () => {
    const { cache, entries } = createMemoryCache();
    stubGitHub(() =>
      Response.json([githubRepo({ owner: { login: "teles" }, size: 1234 })]),
    );

    const result = await loadPublicRepos({
      username: "teles",
      cacheOrigin: CACHE_ORIGIN,
      cache,
      now: NOW,
    });

    const [key] = [...entries.keys()];
    const cached = JSON.parse(entries.get(key ?? "") ?? "{}");

    expect(key).toBe("https://api.gitkut.com/__cache/github/public-repos/v2/teles");
    expect(cached.fetchedAt).toBe(NOW);
    expect(cached.repos).toEqual(result.repos);
    expect(result.repos[0]).not.toHaveProperty("owner");
    expect(result.repos[0]).not.toHaveProperty("size");
  });
});
