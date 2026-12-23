import {
  fetchGitHubFollowIds,
  GitHubRequestError,
  type GitHubAppCredentials,
} from "./github.js";
import type { AfterResponse, RepoCacheStore } from "./publicRepos.js";

/** Who someone follows changes slowly; an hour-old copy is good enough. */
export const FOLLOWS_FRESH_FOR_MS = 60 * 60 * 1000;
/** Up to 300 accounts each way: enough to find the people one knows. */
export const FOLLOWS_MAX_PAGES = 3;
const KEEP_FOR_SECONDS = 24 * 60 * 60;

export type GitHubFollows = {
  following: number[];
  followers: number[];
};

export type GitHubFollowsResult = GitHubFollows & {
  source: "github" | "cache" | "stale-cache" | "unavailable";
};

type CachedFollows = GitHubFollows & { fetchedAt: number };

/**
 * Who a GitHub account follows and who follows it, by numeric id. Served from
 * the cache while fresh, from an older copy when GitHub fails, and as empty
 * lists as a last resort. Never throws.
 */
export async function loadGitHubFollows(options: {
  username: string;
  cacheOrigin: string;
  credentials?: GitHubAppCredentials;
  cache?: RepoCacheStore | null;
  /** Serves an old copy right away and renews it after the response. */
  afterResponse?: AfterResponse;
  now?: number;
}): Promise<GitHubFollowsResult> {
  const now = options.now ?? Date.now();
  const cache = options.cache ?? null;
  const cacheKey = `${options.cacheOrigin}/__cache/github/follows/v1/${encodeURIComponent(
    options.username.toLowerCase(),
  )}`;
  const cached = cache ? await readCached(cache, cacheKey) : null;

  if (cached && now - cached.fetchedAt < FOLLOWS_FRESH_FOR_MS) {
    return {
      following: cached.following,
      followers: cached.followers,
      source: "cache",
    };
  }

  if (cached && options.afterResponse) {
    options.afterResponse(loadGitHubFollows({ ...options, afterResponse: undefined }));

    return {
      following: cached.following,
      followers: cached.followers,
      source: "stale-cache",
    };
  }

  let follows: GitHubFollows;

  try {
    const read = { credentials: options.credentials, maxPages: FOLLOWS_MAX_PAGES };
    const [following, followers] = await Promise.all([
      fetchGitHubFollowIds(options.username, "following", read),
      fetchGitHubFollowIds(options.username, "followers", read),
    ]);

    follows = { following, followers };
  } catch (cause) {
    console.error("Failed to load GitHub follows.", {
      username: options.username,
      fallback: cached ? "stale-cache" : "none",
      ...(cause instanceof GitHubRequestError
        ? { status: cause.status, rateLimitRemaining: cause.rateLimitRemaining }
        : { error: cause instanceof Error ? cause.message : String(cause) }),
    });

    return cached
      ? {
          following: cached.following,
          followers: cached.followers,
          source: "stale-cache",
        }
      : { following: [], followers: [], source: "unavailable" };
  }

  if (cache) {
    try {
      await cache.put(
        cacheKey,
        new Response(JSON.stringify({ ...follows, fetchedAt: now }), {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": `public, max-age=${KEEP_FOR_SECONDS}`,
          },
        }),
      );
    } catch (cause) {
      console.error("Failed to cache GitHub follows.", cause);
    }
  }

  return { ...follows, source: "github" };
}

async function readCached(
  cache: RepoCacheStore,
  cacheKey: string,
): Promise<CachedFollows | null> {
  try {
    const response = await cache.match(cacheKey);
    const value = response ? ((await response.json()) as Partial<CachedFollows>) : null;

    if (
      !value ||
      typeof value.fetchedAt !== "number" ||
      !Array.isArray(value.following) ||
      !Array.isArray(value.followers)
    ) {
      return null;
    }

    return {
      fetchedAt: value.fetchedAt,
      following: value.following,
      followers: value.followers,
    };
  } catch {
    return null;
  }
}
