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
import {
  countNewScraps,
  createScrap,
  deleteScrap,
  listScraps,
  markScrapsSeen,
  normalizeScrapMessage,
  SCRAP_MAX_LENGTH,
  scrapCooldownSeconds,
  SCRAPS_MAX_PAGE_SIZE,
  SCRAPS_PAGE_SIZE,
} from "./scraps.js";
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
const PRIVATE_ROUTES = [
  "/auth/*",
  "/api/me",
  "/api/profile",
  "/api/repos",
  "/api/scraps/*",
  "/api/scrapbook/*",
];
// A scrap is at most 500 characters; nothing the API accepts needs more.
const MAX_JSON_BODY_LENGTH = 8000;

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
      allowMethods: ["GET", "POST", "DELETE", "OPTIONS"],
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
        "/api/profiles/:slug/scraps",
        "/api/repos",
        "/api/scraps/:id",
        "/api/scrapbook/seen",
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
    const newScraps = await countNewScraps(
      database(c),
      profile.userId,
      profile.scrapsSeenAt,
    );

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
      slug: profile.slug,
      newScraps,
      scrapsSeenAt: profile.scrapsSeenAt,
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
    const profile = await findPublicProfile(c);

    if (profile instanceof Response) {
      return profile;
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

  // A scrapbook is as public as the profile it belongs to: anyone can read
  // it, newest scrap first.
  app.get("/api/profiles/:slug/scraps", async (c) => {
    const owner = await findPublicProfile(c);

    if (owner instanceof Response) {
      return owner;
    }

    const page = positiveInteger(c.req.query("page")) ?? 1;
    const pageSize = Math.min(
      positiveInteger(c.req.query("limit")) ?? SCRAPS_PAGE_SIZE,
      SCRAPS_MAX_PAGE_SIZE,
    );
    const { scraps, total } = await listScraps(database(c), owner.userId, {
      page,
      pageSize,
    });

    return c.json({ scraps, page, pageSize, total });
  });

  app.post("/api/profiles/:slug/scraps", async (c) => {
    const author = await authenticate(c);

    if (author instanceof Response) {
      return author;
    }

    const owner = await findPublicProfile(c);

    if (owner instanceof Response) {
      return owner;
    }

    const body = await readJsonBody(c);
    const message = normalizeScrapMessage(body.message);

    if (!message) {
      return c.json(
        {
          error: `A scrap needs between 1 and ${SCRAP_MAX_LENGTH} characters.`,
          code: "invalid_message",
        },
        400,
      );
    }

    const cooldown = await scrapCooldownSeconds(database(c), author.userId);

    if (cooldown > 0) {
      c.header("Retry-After", String(cooldown));

      return c.json(
        {
          error: "You are writing scraps too fast. Try again in a moment.",
          code: "rate_limited",
        },
        429,
      );
    }

    const scrap = await createScrap(database(c), {
      profileUserId: owner.userId,
      author: {
        userId: author.userId,
        username: author.username,
        name: author.displayName ?? author.name ?? author.username,
        avatarUrl: author.avatarUrl,
      },
      message,
    });

    return c.json({ scrap }, 201);
  });

  // The writer of a scrap and the owner of the page it is on can remove it.
  app.delete("/api/scraps/:id", async (c) => {
    const actor = await authenticate(c);

    if (actor instanceof Response) {
      return actor;
    }

    const deleted = await deleteScrap(database(c), {
      scrapId: c.req.param("id"),
      actorUserId: actor.userId,
    });

    return deleted
      ? c.json({ ok: true })
      : c.json({ error: "Scrap was not found." }, 404);
  });

  // Called when the owner opens their scrapbook: from here on, only scraps
  // written later count as new.
  app.post("/api/scrapbook/seen", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    const seenAt = await markScrapsSeen(database(c), user.userId);

    return c.json({ ok: true, seenAt });
  });

  // Resolves the :slug of a route to a profile anyone may see, or to the
  // response that says there is none.
  async function findPublicProfile(
    c: Context<AppEnv>,
  ): Promise<GitkutProfileRecord | Response> {
    const slug = normalizeProfileSlug(c.req.param("slug") ?? "");

    if (!slug || isReservedProfileSlug(slug)) {
      return c.json({ error: "Public profile was not found." }, 404);
    }

    if (!c.env.DB) {
      return c.json({ error: "D1 database is not configured." }, 500);
    }

    const profile = await findPublicGitkutProfileBySlug(c.env.DB, slug);

    return profile ?? c.json({ error: "Public profile was not found." }, 404);
  }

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

function database(c: Context<AppEnv>): D1Database {
  if (!c.env.DB) {
    throw new HTTPException(500, {
      res: Response.json({ error: "D1 database is not configured." }, { status: 500 }),
    });
  }

  return c.env.DB;
}

/** The JSON object a request carries, or an empty one when it carries none. */
async function readJsonBody(c: Context<AppEnv>): Promise<Record<string, unknown>> {
  const text = await c.req.text();

  if (text.length > MAX_JSON_BODY_LENGTH) {
    return {};
  }

  try {
    const body: unknown = JSON.parse(text);

    return typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function positiveInteger(value: string | undefined): number | null {
  if (!value || !/^[1-9]\d{0,5}$/.test(value)) {
    return null;
  }

  return Number(value);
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
