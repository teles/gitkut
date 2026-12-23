export type GitHubUser = {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  bio: string | null;
  company: string | null;
  blog: string | null;
  location: string | null;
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
  });

  return response.json() as Promise<GitHubTokenResponse>;
}

export async function fetchGitHubUser(token: string): Promise<GitHubUser> {
  const response = await fetch("https://api.github.com/user", {
    headers: {
      ...GITHUB_API_HEADERS,
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new GitHubRequestError("GitHub user request", response);
  }

  return response.json() as Promise<GitHubUser>;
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
  const response = await fetch(`https://api.github.com/user/${githubId}`, {
    headers: publicApiHeaders(credentials),
  });

  if (!response.ok) {
    throw new GitHubRequestError("GitHub user by id request", response);
  }

  return response.json() as Promise<GitHubUser>;
}

// Three pages cover 300 repositories. The few accounts with more are read up to
// there, most recently updated first.
const REPO_PAGE_SIZE = 100;
const REPO_MAX_PAGES = 3;

/** The public repositories of an account, most recently updated first. */
export async function fetchPublicReposByUsername(
  username: string,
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
    const response = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?${params}`,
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
    const response = await fetch(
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
