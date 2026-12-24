export type GitkutConfig = {
  githubClientId: string;
  githubClientSecret: string;
  githubRedirectUri: string;
  webOrigin: string;
  corsAllowedOrigins: string[];
  cookieSecure: boolean;
  cookieSameSite: "Lax" | "None";
  cookieDomain: string | undefined;
  /** GitHub ids of the people who review reported scraps. */
  moderatorGitHubIds: number[];
};

/** The rate limiting binding of Cloudflare Workers. */
export type RateLimiter = {
  limit(options: { key: string }): Promise<{ success: boolean }>;
};

export type WorkerBindings = {
  DB?: D1Database;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  GITHUB_CALLBACK_URL?: string;
  FRONTEND_URL?: string;
  CORS_ALLOWED_ORIGINS?: string;
  COOKIE_SECURE?: string;
  COOKIE_SAME_SITE?: string;
  MODERATOR_GITHUB_IDS?: string;
  /** Requests that change data or sign in, per IP address. */
  WRITE_LIMITER?: RateLimiter;
  /** What one account may make Gitkut ask GitHub, out of a budget all share. */
  GITHUB_LIMITER?: RateLimiter;
};

const DEFAULT_REDIRECT_URI = "http://localhost:8787/auth/github/callback";
const DEFAULT_WEB_ORIGIN = "http://localhost:5173";
const LOCAL_WEB_ORIGINS = [DEFAULT_WEB_ORIGIN, "http://127.0.0.1:5173"];

export function configFromRecord(env: WorkerBindings): GitkutConfig {
  const webOrigin = env.FRONTEND_URL ?? DEFAULT_WEB_ORIGIN;
  // Local origins are only trusted while the web app itself runs locally. A
  // deployed API must not accept credentialed requests from localhost pages.
  const corsAllowedOrigins = uniqueOrigins([
    ...(isLocalOrigin(webOrigin) ? LOCAL_WEB_ORIGINS : []),
    webOrigin,
    ...parseOriginList(env.CORS_ALLOWED_ORIGINS),
  ]);

  return {
    githubClientId: env.GITHUB_CLIENT_ID ?? "",
    githubClientSecret: env.GITHUB_CLIENT_SECRET ?? "",
    githubRedirectUri: env.GITHUB_CALLBACK_URL ?? DEFAULT_REDIRECT_URI,
    webOrigin,
    corsAllowedOrigins,
    cookieSecure:
      env.COOKIE_SECURE === undefined
        ? shouldUseSecureCookies(webOrigin)
        : env.COOKIE_SECURE === "true",
    cookieSameSite: env.COOKIE_SAME_SITE === "None" ? "None" : "Lax",
    cookieDomain: getCookieDomain(webOrigin),
    moderatorGitHubIds: parseGitHubIds(env.MODERATOR_GITHUB_IDS),
  };
}

export function isLocalHostname(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
}

function isLocalOrigin(origin: string): boolean {
  try {
    return isLocalHostname(new URL(origin).hostname);
  } catch {
    return false;
  }
}

function getCookieDomain(webOrigin: string): string | undefined {
  try {
    const hostname = new URL(webOrigin).hostname;
    if (isLocalHostname(hostname)) {
      return undefined;
    }
    const parts = hostname.split(".");
    if (parts.length >= 2) {
      return `.${parts.slice(-2).join(".")}`;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function shouldUseSecureCookies(webOrigin: string): boolean {
  return !isLocalOrigin(webOrigin);
}

// Anything that is not a plain id is dropped, so a typo never lets someone in.
function parseGitHubIds(value: string | undefined): number[] {
  return (value ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => /^[1-9]\d{0,14}$/.test(id))
    .map(Number);
}

function parseOriginList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function uniqueOrigins(origins: string[]): string[] {
  return [...new Set(origins.map(normalizeOrigin).filter(Boolean))];
}

function normalizeOrigin(origin: string): string {
  try {
    return new URL(origin).origin;
  } catch {
    return "";
  }
}
