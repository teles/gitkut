export type GitHubUser = {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  bio: string | null;
  location: string | null;
  /** The site they gave, as typed. */
  blog?: string | null;
  followers: number;
  following: number;
  public_repos: number;
  created_at: string;
};

export type GitHubRepo = {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  /** The site of the project, as typed. */
  homepage?: string | null;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  fork: boolean;
  updated_at: string;
};

export type GitHubTokenResponse = {
  access_token?: string;
  token_type?: string;
  scope?: string;
  error?: string;
  error_description?: string;
};

export type GitHubAppCredentials = {
  clientId: string;
  clientSecret: string;
};

export class GitHubRequestError extends Error {
  readonly status: number;
  readonly rateLimitRemaining: string | null;
  readonly rateLimitReset: string | null;

  constructor(label: string, response: Response) {
    super(`${label} failed: ${response.status}`);
    this.name = "GitHubRequestError";
    this.status = response.status;
    this.rateLimitRemaining = response.headers.get("x-ratelimit-remaining");
    this.rateLimitReset = response.headers.get("x-ratelimit-reset");
  }
}

// GitHub usually answers in a fraction of a second. Past this, whoever is
// waiting for a page is better served by the copy we already have.
const GITHUB_TIMEOUT_MS = 4000;
// After GitHub fails it is left alone for a moment, instead of being asked
// again by every request that comes in meanwhile.
const PAUSE_AFTER_FAILURE_MS = 30 * 1000;
const LONGEST_PAUSE_MS = 60 * 60 * 1000;

let pausedUntil = 0;

/** Thrown without asking GitHub, while it is being left alone. */
export class GitHubPausedError extends Error {
  constructor() {
    super("GitHub is not being asked for now.");
    this.name = "GitHubPausedError";
  }
}

/** Forgets that GitHub failed. For tests, which share this module. */
export function resumeGitHub(): void {
  pausedUntil = 0;
}

function pauseGitHub(forMs: number): void {
  pausedUntil = Math.max(
    pausedUntil,
    Date.now() + Math.min(Math.max(forMs, 0), LONGEST_PAUSE_MS),
  );
}

/**
 * A request made as the app, out of the 5,000 an hour all of Gitkut shares. It
 * gives up after a few seconds, and once GitHub fails or says the hour is
 * spent, the next ones fail at once until it is worth asking again.
 */
async function askGitHub(url: string, init: RequestInit = {}): Promise<Response> {
  if (Date.now() < pausedUntil) {
    throw new GitHubPausedError();
  }

  let response: Response;

  try {
    response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
    });
  } catch (cause) {
    pauseGitHub(PAUSE_AFTER_FAILURE_MS);

    throw cause;
  }

  if (response.status >= 500) {
    pauseGitHub(PAUSE_AFTER_FAILURE_MS);
  } else if (response.status === 403 || response.status === 429) {
    const retryAfter = Number(response.headers.get("retry-after"));
    const reset = Number(response.headers.get("x-ratelimit-reset")) * 1000;

    if (Number.isFinite(retryAfter) && retryAfter > 0) {
      pauseGitHub(retryAfter * 1000);
    } else if (response.headers.get("x-ratelimit-remaining") === "0") {
      pauseGitHub(reset > Date.now() ? reset - Date.now() : PAUSE_AFTER_FAILURE_MS);
    }
  }

  return response;
}

const GITHUB_API_HEADERS = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "Gitkut Local Dev",
};

export async function exchangeCodeForToken(params: {
  clientId: string;
  clientSecret: string;
  code: string;
  redirectUri: string;
}): Promise<GitHubTokenResponse> {
  const body = new URLSearchParams({
    client_id: params.clientId,
    client_secret: params.clientSecret,
    code: params.code,
    redirect_uri: params.redirectUri,
  });

  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new GitHubRequestError("GitHub token request", response);
  }

  return response.json() as Promise<GitHubTokenResponse>;
}

export async function fetchGitHubUser(token: string): Promise<GitHubUser> {
  const response = await fetch("https://api.github.com/user", {
    headers: {
      ...GITHUB_API_HEADERS,
      Authorization: `Bearer ${token}`,
    },
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new GitHubRequestError("GitHub user request", response);
  }

  return response.json() as Promise<GitHubUser>;
}

/**
 * Makes GitHub forget the token of a sign-in, which nobody needs any more. With
 * `grant`, it forgets that the person ever authorised Gitkut, and with that the
 * wider permission older versions asked for: GitHub would keep handing it out.
 * A failure is not worth stopping a sign-in.
 */
export async function revokeGitHubToken(
  token: string,
  credentials: GitHubAppCredentials,
  options: { grant: boolean },
): Promise<void> {
  try {
    const response = await fetch(
      `https://api.github.com/applications/${credentials.clientId}/${options.grant ? "grant" : "token"}`,
      {
        method: "DELETE",
        headers: {
          ...publicApiHeaders(credentials),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ access_token: token }),
        signal: AbortSignal.timeout(3000),
      },
    );

    if (!response.ok) {
      console.error(`GitHub did not revoke a sign-in token: ${response.status}`);
    }
  } catch {
    console.error("GitHub could not be reached to revoke a sign-in token.");
  }
}

// Anonymous GitHub calls share 60 requests/hour per egress IP, and a Worker
// shares its egress IPs with every other Cloudflare customer, so that quota is
// usually already spent. Authenticating as the OAuth app gives the app its own
// 5,000 requests/hour, whatever IP the request leaves from.
function publicApiHeaders(credentials?: GitHubAppCredentials): Record<string, string> {
  const headers: Record<string, string> = { ...GITHUB_API_HEADERS };

  if (credentials?.clientId && credentials.clientSecret) {
    headers.Authorization = `Basic ${btoa(
      `${credentials.clientId}:${credentials.clientSecret}`,
    )}`;
  }

  return headers;
}

/**
 * Reads the public data of a GitHub account by its numeric id, which stays the
 * same when the account is renamed. It needs no token from that user.
 */
export async function fetchGitHubUserById(
  githubId: number,
  credentials?: GitHubAppCredentials,
): Promise<GitHubUser> {
  const response = await askGitHub(`https://api.github.com/user/${githubId}`, {
    headers: publicApiHeaders(credentials),
  });

  if (!response.ok) {
    throw new GitHubRequestError("GitHub user by id request", response);
  }

  return response.json() as Promise<GitHubUser>;
}

/**
 * The addresses someone shows on their public GitHub profile, as they typed
 * them: their site and their accounts elsewhere.
 */
export async function fetchGitHubLinks(
  account: { id: number; username: string },
  credentials?: GitHubAppCredentials,
): Promise<string[]> {
  const [user, response] = await Promise.all([
    fetchGitHubUserById(account.id, credentials),
    askGitHub(
      `https://api.github.com/users/${encodeURIComponent(account.username)}/social_accounts`,
      { headers: publicApiHeaders(credentials) },
    ),
  ]);

  if (!response.ok) {
    throw new GitHubRequestError("GitHub social accounts request", response);
  }

  const accounts = (await response.json()) as { url: string }[];

  return [...(user.blog ? [user.blog] : []), ...accounts.map(({ url }) => url)];
}

/** What the public API tells about any account, a person's or not. */
export type GitHubAccount = {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string;
  type: string;
};

/** Looks an account up by its username. Null when there is none. */
export async function fetchGitHubAccount(
  username: string,
  credentials?: GitHubAppCredentials,
): Promise<GitHubAccount | null> {
  const response = await askGitHub(
    `https://api.github.com/users/${encodeURIComponent(username)}`,
    { headers: publicApiHeaders(credentials) },
  );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new GitHubRequestError("GitHub account request", response);
  }

  return response.json() as Promise<GitHubAccount>;
}

/**
 * The README of a public repository, as the HTML GitHub shows. Null when the
 * repository or the README does not exist.
 */
export async function fetchReadmeHtml(
  username: string,
  repo: string,
  credentials?: GitHubAppCredentials,
): Promise<string | null> {
  const response = await askGitHub(
    `https://api.github.com/repos/${encodeURIComponent(username)}/${repo}/readme`,
    {
      headers: {
        ...publicApiHeaders(credentials),
        Accept: "application/vnd.github.html+json",
      },
    },
  );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new GitHubRequestError("GitHub README request", response);
  }

  return response.text();
}

// Three pages cover 300 repositories. The few accounts with more are read up to
// there, most recently updated first.
const REPO_PAGE_SIZE = 100;
const REPO_MAX_PAGES = 3;

/**
 * The public repositories of an account, most recently updated first. Asked by
 * the account's id: a username can change hands, and the id never does.
 */
export async function fetchPublicReposById(
  githubId: number,
  credentials?: GitHubAppCredentials,
): Promise<GitHubRepo[]> {
  const repos = new Map<number, GitHubRepo>();

  for (let page = 1; page <= REPO_MAX_PAGES; page += 1) {
    const params = new URLSearchParams({
      sort: "updated",
      direction: "desc",
      per_page: String(REPO_PAGE_SIZE),
      page: String(page),
    });
    const response = await askGitHub(
      `https://api.github.com/user/${githubId}/repos?${params}`,
      { headers: publicApiHeaders(credentials) },
    );

    if (!response.ok) {
      throw new GitHubRequestError("GitHub public repos request", response);
    }

    const batch = (await response.json()) as GitHubRepo[];

    // A repository updated between two requests can show up on both pages.
    for (const repo of batch) {
      if (!repos.has(repo.id)) {
        repos.set(repo.id, repo);
      }
    }

    if (batch.length < REPO_PAGE_SIZE) {
      break;
    }
  }

  return [...repos.values()];
}

export type GitHubFollowKind = "following" | "followers";

/**
 * The numeric ids of the accounts someone follows, or of their followers, read
 * a hundred at a time up to `maxPages` pages.
 */
export async function fetchGitHubFollowIds(
  username: string,
  kind: GitHubFollowKind,
  options: { credentials?: GitHubAppCredentials; maxPages: number },
): Promise<number[]> {
  const ids: number[] = [];

  for (let page = 1; page <= options.maxPages; page += 1) {
    const params = new URLSearchParams({ per_page: "100", page: String(page) });
    const response = await askGitHub(
      `https://api.github.com/users/${encodeURIComponent(username)}/${kind}?${params}`,
      { headers: publicApiHeaders(options.credentials) },
    );

    if (!response.ok) {
      throw new GitHubRequestError(`GitHub ${kind} request`, response);
    }

    const accounts = (await response.json()) as { id: number }[];

    ids.push(...accounts.map((account) => account.id));

    if (accounts.length < 100) {
      break;
    }
  }

  return ids;
}
