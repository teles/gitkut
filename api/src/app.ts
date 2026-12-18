import { Hono, type Context } from "hono";
import { cors } from "hono/cors";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { HTTPException } from "hono/http-exception";
import { isLocalHostname, type GitkutConfig, type WorkerBindings } from "./config.js";
import {
  findGitkutProfileByGitHubId,
  findGitkutProfileBySessionId,
  findPublicGitkutProfileBySlug,
  getGitkutUserId,
  syncGitHubUserWithD1,
  type GitkutProfileRecord,
} from "./database.js";
import {
  exchangeCodeForToken,
  fetchGitHubUser,
  fetchGitHubUserById,
  type GitHubRepo,
} from "./github.js";
import {
  getDefaultRepoCache,
  GITHUB_DATA_FRESH_FOR_MS,
  loadPublicRepos,
  type RepoCacheStore,
} from "./publicRepos.js";
import { createSession, deleteSession, SESSION_MAX_AGE_SECONDS } from "./sessions.js";
import { isReservedProfileSlug, normalizeProfileSlug } from "./slugs.js";

type AppVariables = {
  config: GitkutConfig;
};

type AppEnv = {
  Bindings: WorkerBindings;
  Variables: AppVariables;
};

type AppDependencies = {
  repoCache?: RepoCacheStore | null;
};

const SESSION_COOKIE = "gitkut_session";
// Up to v0.3.3 the session was the visitor's GitHub token, kept in this cookie.
// The API no longer reads it; it only expires the cookie when one shows up.
const LEGACY_TOKEN_COOKIE = "gitkut_github_token";
const STATE_COOKIE = "gitkut_oauth_state";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
// A signed-in user can ask for a fresh read from GitHub, at most this often.
const FORCED_REFRESH_FLOOR_MS = 60 * 1000;

// One year, this host only: `includeSubDomains` and `preload` would commit every
// other gitkut.com subdomain to HTTPS and are hard to take back.
const STRICT_TRANSPORT_SECURITY = "max-age=31536000";
// The API only answers with JSON and redirects, so nothing it serves may load
// subresources or be framed.
const API_CONTENT_SECURITY_POLICY = "default-src 'none'; frame-ancestors 'none'";
// Responses that depend on the visitor's session must never be stored.
const PRIVATE_ROUTES = ["/auth/*", "/api/me", "/api/profile", "/api/repos"];

export function createApp(config: GitkutConfig, dependencies: AppDependencies = {}) {
  const app = new Hono<AppEnv>();

  app.use("*", async (c, next) => {
    await next();

    c.header("X-Content-Type-Options", "nosniff");
    c.header("X-Frame-Options", "DENY");
    c.header("Content-Security-Policy", API_CONTENT_SECURITY_POLICY);

    if (new URL(c.req.url).protocol === "https:") {
      c.header("Strict-Transport-Security", STRICT_TRANSPORT_SECURITY);
    }
  });

  app.use("*", async (c, next) => {
    const url = new URL(c.req.url);

    // Plain HTTP only makes sense in local development.
    if (url.protocol === "http:" && !isLocalHostname(url.hostname)) {
      url.protocol = "https:";
      const isSafeMethod = c.req.method === "GET" || c.req.method === "HEAD";

      return c.redirect(url.toString(), isSafeMethod ? 301 : 308);
    }

    await next();
  });

  for (const route of PRIVATE_ROUTES) {
    app.use(route, async (c, next) => {
      await next();
      c.header("Cache-Control", "no-store");
    });
  }

  app.use("*", async (c, next) => {
    c.set("config", config);
    await next();
  });

  app.onError((error, c) => {
    if (error instanceof HTTPException) {
      return error.getResponse();
    }

    console.error(error);

    return c.text("Internal Server Error", 500);
  });

  app.use(
    "*",
    cors({
      origin: (origin) => {
        return config.corsAllowedOrigins.includes(origin) ? origin : null;
      },
      credentials: true,
      allowHeaders: ["Content-Type", "Authorization"],
      allowMethods: ["GET", "POST", "OPTIONS"],
      maxAge: 600,
    }),
  );

  // Browsers attach the session cookie to requests that other sites trigger,
  // so anything that changes state must name one of our own pages as its
  // origin. Browsers send Origin on every such request and scripts cannot
  // forge it.
  app.use("*", async (c, next) => {
    if (!SAFE_METHODS.has(c.req.method)) {
      const origin = c.req.header("origin");

      if (!origin || !config.corsAllowedOrigins.includes(origin)) {
        return c.json(
          { error: "Requests that change data must come from the Gitkut web app." },
          403,
        );
      }
    }

    await next();
  });

  app.get("/health", (c) => {
    return c.json({ ok: true });
  });

  app.get("/", (c) => {
    return c.json({
      name: "Gitkut API",
      runtime: "cloudflare-worker",
      routes: [
        "/health",
        "/auth/github",
        "/auth/github/callback",
        "/auth/logout",
        "/api/me",
        "/api/profile",
        "/api/profiles/:slug",
        "/api/repos",
      ],
    });
  });

  app.get("/auth/github", (c) => {
    const appConfig = c.get("config");

    if (!appConfig.githubClientId) {
      return c.json({ error: "Configure GITHUB_CLIENT_ID in api/.env." }, 500);
    }

    const state = crypto.randomUUID();
    const loginUrl = new URL("https://github.com/login/oauth/authorize");
    loginUrl.searchParams.set("client_id", appConfig.githubClientId);
    loginUrl.searchParams.set("redirect_uri", appConfig.githubRedirectUri);
    loginUrl.searchParams.set("scope", "read:user");
    loginUrl.searchParams.set("state", state);

    setCookie(c, STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: appConfig.cookieSameSite,
      secure: appConfig.cookieSecure,
      path: "/",
      maxAge: 10 * 60,
    });

    return c.redirect(loginUrl.toString());
  });

  app.get("/auth/github/callback", async (c) => {
    const appConfig = c.get("config");
    const code = c.req.query("code");
    const returnedState = c.req.query("state");
    const storedState = getCookie(c, STATE_COOKIE);
    const oauthError = c.req.query("error");

    if (oauthError) {
      return c.redirect(`${appConfig.webOrigin}/?login=error`);
    }

    if (!appConfig.githubClientId || !appConfig.githubClientSecret) {
      return c.json(
        {
          error: "Configure GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in api/.env.",
        },
        500,
      );
    }

    if (!code) {
      return c.json({ error: "Callback is missing the code parameter." }, 400);
    }

    if (!returnedState || !storedState || returnedState !== storedState) {
      return c.json({ error: "OAuth state is invalid or expired." }, 400);
    }

    if (!c.env.DB) {
      return c.json({ error: "D1 database is not configured." }, 500);
    }

    const tokenResponse = await exchangeCodeForToken({
      clientId: appConfig.githubClientId,
      clientSecret: appConfig.githubClientSecret,
      code,
      redirectUri: appConfig.githubRedirectUri,
    });

    if (!tokenResponse.access_token) {
      return c.json(
        {
          error: "Could not get an access token from GitHub.",
          details: tokenResponse.error_description ?? tokenResponse.error,
        },
        502,
      );
    }

    // The GitHub token is used once, to learn who signed in, and then dropped:
    // from here on the browser is recognised by a session of our own.
    let sessionId: string;

    try {
      const githubUser = await fetchGitHubUser(tokenResponse.access_token);

      await syncGitHubUserWithD1(c.env.DB, githubUser, { login: true });
      sessionId = await createSession(c.env.DB, getGitkutUserId(githubUser.id));
    } catch (cause) {
      console.error("Failed to start a Gitkut session.", cause);

      return c.redirect(`${appConfig.webOrigin}/?login=error`);
    }

    setCookie(c, SESSION_COOKIE, sessionId, {
      ...sessionCookieOptions(appConfig),
      domain: appConfig.cookieDomain,
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    if (getCookie(c, LEGACY_TOKEN_COOKIE)) {
      expireCookie(c, appConfig, LEGACY_TOKEN_COOKIE);
    }

    deleteCookie(c, STATE_COOKIE, {
      path: "/",
    });

    return c.redirect(`${appConfig.webOrigin}/dashboard`);
  });

  app.post("/auth/logout", async (c) => {
    const sessionId = getCookie(c, SESSION_COOKIE);

    if (sessionId && c.env.DB) {
      try {
        await deleteSession(c.env.DB, sessionId);
      } catch (cause) {
        console.error("Failed to delete the session.", cause);
      }
    }

    expireSessionCookies(c, config);

    return c.json({ ok: true });
  });

  app.get("/api/me", async (c) => {
    const session = await authenticate(c);

    if (session instanceof Response) {
      return session;
    }

    const profile = await withFreshGitHubData(c, session);

    return c.json({
      id: profile.githubId,
      username: profile.username,
      name: profile.name,
      avatarUrl: profile.avatarUrl,
      url: profile.githubUrl,
      bio: profile.githubBio,
      followers: profile.followers,
      following: profile.following,
      publicRepos: profile.publicRepos,
      githubCreatedAt: profile.githubCreatedAt,
    });
  });

  app.get("/api/profile", async (c) => {
    const session = await authenticate(c);

    if (session instanceof Response) {
      return session;
    }

    return c.json(await withFreshGitHubData(c, session));
  });

  app.get("/api/profiles/:slug", async (c) => {
    const slug = normalizeProfileSlug(c.req.param("slug"));

    if (!slug || isReservedProfileSlug(slug)) {
      return c.json({ error: "Public profile was not found." }, 404);
    }

    if (!c.env.DB) {
      return c.json({ error: "D1 database is not configured." }, 500);
    }

    const profile = await findPublicGitkutProfileBySlug(c.env.DB, slug);

    if (!profile) {
      return c.json({ error: "Public profile was not found." }, 404);
    }

    const repos = await loadRepos(c, profile.username, GITHUB_DATA_FRESH_FOR_MS);

    return c.json({
      profile: {
        slug: profile.slug,
        displayName: profile.displayName,
        gitkutBio: profile.gitkutBio,
        mood: profile.mood,
        currentlyHackingOn: profile.currentlyHackingOn,
        theme: profile.theme,
        isPublic: profile.isPublic,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt,
      },
      user: {
        id: profile.githubId,
        username: profile.username,
        name: profile.displayName ?? profile.name,
        avatarUrl: profile.avatarUrl,
        url: profile.githubUrl,
        bio: profile.gitkutBio ?? profile.githubBio,
        followers: profile.followers,
        following: profile.following,
        publicRepos: profile.publicRepos,
        githubCreatedAt: profile.githubCreatedAt,
      },
      repos: repos.map(serializeRepo),
    });
  });

  app.get("/api/repos", async (c) => {
    const session = await authenticate(c);

    if (session instanceof Response) {
      return session;
    }

    const repos = await loadRepos(c, session.username, freshnessWindow(c));

    return c.json(repos.map(serializeRepo));
  });

  // Resolves the session cookie to the profile of the signed-in user, or to
  // the 401 to send back. A cookie that matches no live session is expired on
  // the way out, so the browser stops presenting it.
  async function authenticate(
    c: Context<AppEnv>,
  ): Promise<GitkutProfileRecord | Response> {
    const sessionId = getCookie(c, SESSION_COOKIE);

    if (sessionId && !c.env.DB) {
      return c.json({ error: "D1 database is not configured." }, 500);
    }

    const profile = sessionId
      ? await findGitkutProfileBySessionId(c.env.DB, sessionId)
      : null;

    if (profile) {
      return profile;
    }

    if (sessionId || getCookie(c, LEGACY_TOKEN_COOKIE)) {
      expireSessionCookies(c, config);
    }

    return c.json({ error: "User is not authenticated." }, 401);
  }

  // The GitHub fields of a user are a copy kept in D1. Renew the copy when it
  // is older than the freshness window; if GitHub cannot be reached, the copy
  // we have is still a good answer.
  async function withFreshGitHubData(
    c: Context<AppEnv>,
    profile: GitkutProfileRecord,
  ): Promise<GitkutProfileRecord> {
    const syncedAt = Date.parse(profile.githubSyncedAt);

    if (Number.isFinite(syncedAt) && Date.now() - syncedAt < freshnessWindow(c)) {
      return profile;
    }

    try {
      const githubUser = await fetchGitHubUserById(profile.githubId, {
        clientId: config.githubClientId,
        clientSecret: config.githubClientSecret,
      });

      await syncGitHubUserWithD1(c.env.DB, githubUser, { login: false });

      return (await findGitkutProfileByGitHubId(c.env.DB, profile.githubId)) ?? profile;
    } catch (cause) {
      console.error("Failed to refresh the GitHub data of a user.", {
        githubId: profile.githubId,
        error: cause instanceof Error ? cause.message : String(cause),
      });

      return profile;
    }
  }

  async function loadRepos(
    c: Context<AppEnv>,
    username: string,
    freshForMs: number,
  ): Promise<GitHubRepo[]> {
    const { repos } = await loadPublicRepos({
      username,
      cacheOrigin: new URL(c.req.url).origin,
      credentials: {
        clientId: config.githubClientId,
        clientSecret: config.githubClientSecret,
      },
      cache:
        dependencies.repoCache === undefined
          ? getDefaultRepoCache()
          : dependencies.repoCache,
      freshForMs,
    });

    return repos;
  }

  return app;
}

// `?refresh=1` is what the dashboard's Refresh button sends.
function freshnessWindow(c: Context<AppEnv>): number {
  return c.req.query("refresh") === "1"
    ? FORCED_REFRESH_FLOOR_MS
    : GITHUB_DATA_FRESH_FOR_MS;
}

function sessionCookieOptions(config: GitkutConfig) {
  return {
    httpOnly: true,
    sameSite: config.cookieSameSite,
    secure: config.cookieSecure,
    path: "/",
  };
}

// A browser only drops a cookie when name, path and domain all match the ones
// it was set with. Cookies are issued with a Domain in production and without
// one locally, so expire both variants.
function expireCookie(c: Context<AppEnv>, config: GitkutConfig, name: string) {
  const options = sessionCookieOptions(config);

  deleteCookie(c, name, options);

  if (config.cookieDomain) {
    deleteCookie(c, name, { ...options, domain: config.cookieDomain });
  }
}

function expireSessionCookies(c: Context<AppEnv>, config: GitkutConfig) {
  expireCookie(c, config, SESSION_COOKIE);

  if (getCookie(c, LEGACY_TOKEN_COOKIE)) {
    expireCookie(c, config, LEGACY_TOKEN_COOKIE);
  }
}

function serializeRepo(repo: GitHubRepo) {
  return {
    id: repo.id,
    name: repo.name,
    fullName: repo.full_name,
    url: repo.html_url,
    description: repo.description,
    language: repo.language,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    isFork: repo.fork,
    updatedAt: repo.updated_at,
  };
}
