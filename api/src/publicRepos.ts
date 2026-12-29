import {
  fetchPublicReposById,
  GitHubRequestError,
  type GitHubAppCredentials,
  type GitHubRepo,
} from "./github.js";

export const GITHUB_DATA_FRESH_FOR_MS = 10 * 60 * 1000;
const KEEP_FOR_SECONDS = 24 * 60 * 60;

export type RepoCacheStore = {
  match(key: string): Promise<Response | undefined>;
  put(key: string, response: Response): Promise<void>;
};

/** Runs a task that the response does not wait for. */
export type AfterResponse = (task: Promise<unknown>) => void;

export type PublicReposResult = {
  repos: GitHubRepo[];
  source: "github" | "cache" | "stale-cache" | "unavailable";
};

type CachedRepos = {
  fetchedAt: number;
  repos: GitHubRepo[];
};

export function getDefaultRepoCache(): RepoCacheStore | null {
  const storage = (globalThis as { caches?: { default?: RepoCacheStore } }).caches;

  return storage?.default ?? null;
}

// A public profile must still render when GitHub is slow, down or rate
// limiting us: serve repos from the cache while they are fresh, fall back to
// the last copy we have when GitHub fails, and to an empty list as a last
// resort. This function never throws.
export async function loadPublicRepos(options: {
  /** Whose repositories: the id of the account, which a rename does not change. */
  githubId: number;
  cacheOrigin: string;
  credentials?: GitHubAppCredentials;
  cache?: RepoCacheStore | null;
  /** How old a cached copy may be before GitHub is asked again. */
  freshForMs?: number;
  /**
   * Keeps work going after the response. With it, an old copy is served right
   * away and renewed for the next visit; without it, the caller waits.
   */
  afterResponse?: AfterResponse;
  now?: number;
}): Promise<PublicReposResult> {
  const now = options.now ?? Date.now();
  const freshForMs = options.freshForMs ?? GITHUB_DATA_FRESH_FOR_MS;
  const cache = options.cache ?? null;
  const cacheKey = `${options.cacheOrigin}/__cache/github/public-repos/v4/${options.githubId}`;
  const cached = cache ? await readCachedRepos(cache, cacheKey) : null;

  if (cached && now - cached.fetchedAt < freshForMs) {
    return { repos: cached.repos, source: "cache" };
  }

  if (cached && options.afterResponse) {
    options.afterResponse(loadPublicRepos({ ...options, afterResponse: undefined }));

    return { repos: cached.repos, source: "stale-cache" };
  }

  let repos: GitHubRepo[];

  try {
    repos = (await fetchPublicReposById(options.githubId, options.credentials)).map(
      pickRepoFields,
    );
  } catch (cause) {
    // Whose they are is left out: the logs say what failed, never for whom.
    console.error("Failed to load public repos from GitHub.", {
      fallback: cached ? "stale-cache" : "none",
      ...describeFailure(cause),
    });

    return cached
      ? { repos: cached.repos, source: "stale-cache" }
      : { repos: [], source: "unavailable" };
  }

  if (cache) {
    await writeCachedRepos(cache, cacheKey, { fetchedAt: now, repos });
  }

  return { repos, source: "github" };
}

async function readCachedRepos(
  cache: RepoCacheStore,
  cacheKey: string,
): Promise<CachedRepos | null> {
  try {
    const response = await cache.match(cacheKey);

    if (!response) {
      return null;
    }

    const value = (await response.json()) as Partial<CachedRepos> | null;

    if (!value || typeof value.fetchedAt !== "number" || !Array.isArray(value.repos)) {
      return null;
    }

    return { fetchedAt: value.fetchedAt, repos: value.repos };
  } catch {
    return null;
  }
}

async function writeCachedRepos(
  cache: RepoCacheStore,
  cacheKey: string,
  entry: CachedRepos,
): Promise<void> {
  try {
    await cache.put(
      cacheKey,
      new Response(JSON.stringify(entry), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": `public, max-age=${KEEP_FOR_SECONDS}`,
        },
      }),
    );
  } catch (cause) {
    console.error("Failed to cache public repos.", cause);
  }
}

// GitHub sends about a hundred fields per repository; keep only the ones the
// API serves so a cache entry stays small.
function pickRepoFields(repo: GitHubRepo): GitHubRepo {
  return {
    id: repo.id,
    name: repo.name,
    full_name: repo.full_name,
    html_url: repo.html_url,
    homepage: repo.homepage,
    description: repo.description,
    language: repo.language,
    stargazers_count: repo.stargazers_count,
    forks_count: repo.forks_count,
    fork: repo.fork,
    updated_at: repo.updated_at,
  };
}

function describeFailure(cause: unknown): Record<string, unknown> {
  if (cause instanceof GitHubRequestError) {
    return {
      status: cause.status,
      rateLimitRemaining: cause.rateLimitRemaining,
      rateLimitReset: cause.rateLimitReset,
    };
  }

  return { error: cause instanceof Error ? cause.message : String(cause) };
}
