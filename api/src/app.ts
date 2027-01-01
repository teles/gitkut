import { Hono, type Context } from "hono";
import { cors } from "hono/cors";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { HTTPException } from "hono/http-exception";
import { matchedRoutes } from "hono/route";
import { deleteAccount, exportAccount } from "./account.js";
import { loadAvatar } from "./avatar.js";
import {
  averageCompliments,
  findGivenCompliments,
  giveCompliments,
  parseCompliments,
} from "./compliments.js";
import {
  buildCardBadge,
  buildScrapsBadge,
  buildSmallBadge,
  type ProfileBadge,
} from "./badge.js";
import {
  blockUser,
  findBlocks,
  findUserIdByUsername,
  listBlocked,
  unblockUser,
} from "./blocks.js";
import { CARD_REPOS, type ProfileCard } from "./cardLayout.js";
import { isLocalHostname, type GitkutConfig, type WorkerBindings } from "./config.js";
import {
  findGitkutProfileByGitHubId,
  findGitkutProfileBySessionId,
  findOtherHoldersOfUsername,
  findPublicGitkutProfileBySlug,
  getGitkutUserId,
  hasGitkutUser,
  isProfileLocale,
  setProfileLocale,
  setScrapsPolicy,
  setShowReadme,
  syncGitHubUserWithD1,
  touchGitHubUser,
  updateGitHubUser,
  vacateUsername,
  type GitkutProfileRecord,
} from "./database.js";
import {
  areFriends,
  countGitkutUsersAmong,
  countIncomingRequests,
  findFriendship,
  findSuggestions,
  friendRequestCooldownSeconds,
  FRIENDS_MAX_PAGE_SIZE,
  FRIENDS_PAGE_SIZE,
  friendsInCommon,
  getRelation,
  listFriends,
  listIncomingRequests,
  listSentRequests,
  removeFriendship,
  requestFriendship,
} from "./friendships.js";
import {
  fetchGitHubLinks,
  exchangeCodeForToken,
  fetchGitHubAccount,
  fetchGitHubUser,
  fetchGitHubUserById,
  type GitHubAccount,
  type GitHubRepo,
  GitHubRequestError,
  type GitHubTokenResponse,
  revokeGitHubToken,
} from "./github.js";
import { MAX_LINKS, normalizeLink, pickLinks, readLinks } from "./links.js";
import {
  deleteNews,
  editNews,
  findNewsOf,
  listNews,
  listReportedNews,
  NEWS_MAX_LENGTH,
  normalizeNewsMessage,
  reportNews,
  resolveNewsReports,
  tellNews,
} from "./news.js";
import {
  loadCardImage,
  KEEP_INCOMPLETE_FOR_SECONDS,
  type Drawing,
} from "./cardCache.js";
import type { FontMetrics } from "./fontMetrics.js";
import { loadGitHubFollows } from "./githubFollows.js";
import {
  getDefaultRepoCache,
  GITHUB_DATA_FRESH_FOR_MS,
  type AfterResponse,
  loadPublicRepos,
  type PublicReposResult,
  type RepoCacheStore,
} from "./publicRepos.js";
import {
  listFeaturedRepos,
  normalizeProfileTexts,
  readFeaturedRepoIds,
  resolveFeaturedRepos,
  saveProfile,
  summarizeRepos,
} from "./profileEditing.js";
import {
  cancelInvite,
  createInvite,
  listInvites,
  OPEN_INVITES_LIMIT,
  settleInvites,
} from "./invites.js";
import { loadReadme } from "./readme.js";
import { listReadmeScraps, README_SCRAPS, setReadmeScrap } from "./readmeScraps.js";
import {
  isReportReason,
  listReportedScraps,
  reportScrap,
  resolveReports,
} from "./reports.js";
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
import {
  acceptTestimonial,
  countWaitingTestimonials,
  declineTestimonial,
  deleteTestimonial,
  findLastScrapBetween,
  findWrittenTestimonial,
  listOwnTestimonials,
  listReportedTestimonials,
  listTestimonials,
  normalizeTestimonial,
  reportTestimonial,
  resolveTestimonialReports,
  TESTIMONIAL_MAX_LENGTH,
  TESTIMONIALS_MAX_PAGE_SIZE,
  TESTIMONIALS_PAGE_SIZE,
  writeTestimonial,
} from "./testimonials.js";

type AppVariables = {
  config: GitkutConfig;
};

type AppEnv = {
  Bindings: WorkerBindings;
  Variables: AppVariables;
};

type AppDependencies = {
  repoCache?: RepoCacheStore | null;
  /** Draws the image shown when a profile is shared, as PNG. */
  renderCard?: (card: ProfileCard) => Promise<Drawing>;
  /** Measures the text of the README badges. */
  fontMetrics?: () => FontMetrics;
};

const SESSION_COOKIE = "gitkut_session";
// Up to v0.3.3 the session was the visitor's GitHub token, kept in this cookie.
// The API no longer reads it; it only expires the cookie when one shows up.
const LEGACY_TOKEN_COOKIE = "gitkut_github_token";
const STATE_COOKIE = "gitkut_oauth_state";
// Whose invite someone is signing in through.
const INVITE_COOKIE = "gitkut_invite";
const GITHUB_USERNAME = /^[a-z\d](?:[a-z\d-]{0,38})$/i;

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
// A signed-in user can ask for a fresh read from GitHub, at most this often.
const FORCED_REFRESH_FLOOR_MS = 60 * 1000;
// Past this, a copy of someone's GitHub data is too old to show even once.
const SERVE_STALE_FOR_MS = 24 * 60 * 60 * 1000;

// One year, this host only: `includeSubDomains` and `preload` would commit every
// other gitkut.com subdomain to HTTPS and are hard to take back.
const STRICT_TRANSPORT_SECURITY = "max-age=31536000";
// The API only answers with JSON and redirects, so nothing it serves may load
// subresources or be framed.
const API_CONTENT_SECURITY_POLICY = "default-src 'none'; frame-ancestors 'none'";
// A badge is an SVG with the photos inside it. It may show those and nothing
// else, also when someone opens it in a tab of its own.
const BADGE_CONTENT_SECURITY_POLICY =
  "default-src 'none'; img-src data:; frame-ancestors 'none'; sandbox";
// The links someone shows on GitHub are offered from a copy for this long.
const LINK_SUGGESTIONS_FRESH_FOR_SECONDS = 10 * 60;
const BADGE_HEADERS = {
  "Content-Type": "image/svg+xml; charset=utf-8",
  "Cache-Control": "public, max-age=3600",
};
// Responses that depend on the visitor's session must never be stored.
const PRIVATE_ROUTES = [
  "/auth/*",
  "/api/me",
  "/api/profile",
  "/api/profile/*",
  "/api/repos",
  "/api/scraps/*",
  "/api/scrapbook/*",
  "/api/friends",
  "/api/friends/*",
  "/api/news",
  "/api/news/*",
  "/api/invites",
  "/api/invites/*",
  "/api/profiles/:slug/friendship",
  "/api/profiles/:slug/news",
  // Public, but what a signed-in person blocked or reported is left out.
  "/api/profiles/:slug/scraps",
  "/api/profiles/:slug/testimonials",
  "/api/profiles/:slug/testimonial",
  "/api/testimonials",
  "/api/testimonials/*",
  "/api/account",
  "/api/blocks",
  "/api/blocks/*",
  "/api/moderation/*",
];
// How many suggestions and friends-in-common one answer carries.
const SUGGESTIONS_LIMIT = 24;
const IN_COMMON_LIMIT = 9;
// How many recent repositories a public profile carries.
const RECENT_REPOS_LIMIT = 12;
// Scraps and bios are at most 500 characters; nothing the API accepts needs more.
const MAX_JSON_BODY_LENGTH = 8000;

export function createApp(config: GitkutConfig, dependencies: AppDependencies = {}) {
  const app = new Hono<AppEnv>();

  app.use("*", async (c, next) => {
    await next();

    c.header("X-Content-Type-Options", "nosniff");
    c.header("X-Frame-Options", "DENY");
    c.header(
      "Content-Security-Policy",
      c.res.headers.get("Content-Type")?.startsWith("image/svg+xml")
        ? BADGE_CONTENT_SECURITY_POLICY
        : API_CONTENT_SECURITY_POLICY,
    );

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
        logSecurityEvent("origin_refused", { route: routeOf(c) });

        return c.json(
          { error: "Requests that change data must come from the Gitkut web app." },
          403,
        );
      }
    }

    await next();
  });

  // The limits on scraps, requests and reports are per account. This one is per
  // address and comes before any account is known.
  app.use("*", async (c, next) => {
    const limiter = c.env?.WRITE_LIMITER;
    const address = c.req.header("cf-connecting-ip");
    const limited =
      !SAFE_METHODS.has(c.req.method) || c.req.path.startsWith("/auth/github");

    if (limiter && address && limited) {
      const { success } = await limiter.limit({ key: address });

      if (!success) {
        logSecurityEvent("address_rate_limited", { route: routeOf(c) });
        c.header("Retry-After", "60");

        return c.json(
          { error: "Too many requests. Try again in a minute.", code: "rate_limited" },
          429,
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
        "/api/profile/language",
        "/api/profile/readme",
        "/api/profiles/:slug",
        "/api/profiles/:slug/readme",
        "/api/profiles/:slug/card.png",
        "/api/profiles/:slug/invite.png",
        "/api/profiles/:slug/badge.svg",
        "/api/profiles/:slug/badge-card.svg",
        "/api/profiles/:slug/badge-scraps.svg",
        "/api/profiles/:slug/scraps",
        "/api/profiles/:slug/friends",
        "/api/profiles/:slug/friendship",
        "/api/repos",
        "/api/scraps/:id",
        "/api/scraps/:id/report",
        "/api/scraps/:id/readme",
        "/api/blocks",
        "/api/account",
        "/api/account/export",
        "/api/scrapbook/seen",
        "/api/scrapbook/settings",
        "/api/friends",
        "/api/friends/requests",
        "/api/friends/requests/sent",
        "/api/friends/suggestions",
        "/api/invites",
        "/api/invites/:username",
      ],
    });
  });

  app.get("/auth/github", (c) => {
    const appConfig = c.get("config");

    if (!appConfig.githubClientId) {
      return c.json({ error: "Configure GITHUB_CLIENT_ID in api/.env." }, 500);
    }

    const asked = normalizeProfileSlug(c.req.query("invite") ?? "");
    const invite = asked && !isReservedProfileSlug(asked) ? asked : "";
    const from = cameFrom(c, appConfig);

    // Signing in makes a page and, through an invite, a friendship. Both start
    // on a page of ours that says so, never by following a link from elsewhere.
    if (from === "elsewhere") {
      return c.redirect(`${appConfig.webOrigin}${invite ? `/invite/${invite}` : "/"}`);
    }

    const state = crypto.randomUUID();
    const loginUrl = new URL("https://github.com/login/oauth/authorize");
    loginUrl.searchParams.set("client_id", appConfig.githubClientId);
    loginUrl.searchParams.set("redirect_uri", appConfig.githubRedirectUri);
    // No scope on purpose: without one, GitHub only gives public information.
    loginUrl.searchParams.set("state", state);

    setCookie(c, STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: appConfig.cookieSameSite,
      secure: appConfig.cookieSecure,
      path: "/",
      maxAge: 10 * 60,
    });

    // A browser that does not say where it came from signs in, but the invite
    // then waits as a request to answer instead of becoming a friendship.
    if (invite && from === "ours") {
      setCookie(c, INVITE_COOKIE, invite, {
        httpOnly: true,
        sameSite: appConfig.cookieSameSite,
        secure: appConfig.cookieSecure,
        path: "/",
        maxAge: 10 * 60,
      });
    } else {
      deleteCookie(c, INVITE_COOKIE, { path: "/" });
    }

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

    if (!c.env.DB) {
      return c.json({ error: "D1 database is not configured." }, 500);
    }

    // Whatever goes wrong from here happens to a person in the middle of signing
    // in: they took too long, opened an old link, or GitHub did not answer. They
    // go back to the home page, which says so and lets them start again.
    const startAgain = () => c.redirect(`${appConfig.webOrigin}/?login=error`);

    if (!code || !returnedState || !storedState || returnedState !== storedState) {
      return startAgain();
    }

    let tokenResponse: GitHubTokenResponse;

    try {
      tokenResponse = await exchangeCodeForToken({
        clientId: appConfig.githubClientId,
        clientSecret: appConfig.githubClientSecret,
        code,
        redirectUri: appConfig.githubRedirectUri,
      });
    } catch (cause) {
      console.error("Failed to exchange a sign-in code with GitHub.", cause);

      return startAgain();
    }

    if (!tokenResponse.access_token) {
      console.error("GitHub gave no token for a sign-in code.", tokenResponse.error);

      return startAgain();
    }

    // The GitHub token is used once, to learn who signed in, and then revoked:
    // from here on the browser is recognised by a session of our own.
    let sessionId: string;
    let firstVisit: boolean;
    let newFriend: string | null = null;
    const invitedBy = normalizeProfileSlug(getCookie(c, INVITE_COOKIE) ?? "") || null;

    try {
      const githubUser = await fetchGitHubUser(tokenResponse.access_token);

      firstVisit = !(await hasGitkutUser(c.env.DB, githubUser.id));
      await releaseUsername(c.env.DB, githubUser);
      await syncGitHubUserWithD1(c.env.DB, githubUser);

      if (firstVisit) {
        newFriend = await settleInvites(c.env.DB, githubUser.id, invitedBy);
      }

      sessionId = await createSession(c.env.DB, getGitkutUserId(githubUser.id));
    } catch (cause) {
      console.error("Failed to start a Gitkut session.", cause);

      return startAgain();
    } finally {
      await revokeGitHubToken(
        tokenResponse.access_token,
        {
          clientId: appConfig.githubClientId,
          clientSecret: appConfig.githubClientSecret,
        },
        { grant: Boolean(tokenResponse.scope) },
      );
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
    deleteCookie(c, INVITE_COOKIE, { path: "/" });

    // A new page is still empty, so the first visit starts by filling it in.
    // Someone who already had one goes back to the invite, to answer it there.
    const next = firstVisit
      ? `/profile/welcome${newFriend ? `?friend=${newFriend}` : ""}`
      : invitedBy
        ? `/invite/${invitedBy}`
        : "/dashboard";

    return c.redirect(`${appConfig.webOrigin}${next}`);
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
    const [newScraps, friendRequests, newTestimonials] = await Promise.all([
      countNewScraps(database(c), profile.userId, profile.scrapsSeenAt),
      countIncomingRequests(database(c), profile.userId),
      countWaitingTestimonials(database(c), profile.userId),
    ]);

    return c.json({
      id: profile.githubId,
      username: profile.username,
      name: profile.displayName ?? profile.name,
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
      friendRequests,
      newTestimonials,
      whoCanWrite: profile.scrapsPolicy,
      showReadme: profile.showReadme,
      locale: profile.locale,
      moderator: isModerator(profile),
    });
  });

  app.get("/api/profile", async (c) => {
    const session = await authenticate(c);

    if (session instanceof Response) {
      return session;
    }

    const profile = await withFreshGitHubData(c, session);

    return c.json({
      ...profile,
      featuredRepos: await listFeaturedRepos(database(c), profile.userId),
    });
  });

  // Saves the whole edit form: the owner's texts and their chosen repositories.
  app.post("/api/profile", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    const body = await readJsonBody(c);
    const result = normalizeProfileTexts(body);

    if ("invalid" in result) {
      return c.json(
        {
          error: `${result.invalid} is missing or too long.`,
          code: "invalid_profile",
          field: result.invalid,
        },
        400,
      );
    }

    const ids = readFeaturedRepoIds(body.featuredRepoIds);

    if (!ids) {
      return c.json(
        {
          error: "featuredRepoIds must list up to 6 different repositories.",
          code: "invalid_repos",
        },
        400,
      );
    }

    // A site one release behind does not send them, which must not erase them.
    const links = body.links === undefined ? undefined : readLinks(body.links);

    if (links === null) {
      return c.json(
        {
          error: `links must list up to ${MAX_LINKS} different https addresses.`,
          code: "invalid_links",
        },
        400,
      );
    }

    const alreadyChosen = await listFeaturedRepos(database(c), user.userId);
    // GitHub is only needed to check repositories that were not chosen before.
    const needsGitHub = ids.some((id) => !alreadyChosen.some((repo) => repo.id === id));
    const available = needsGitHub
      ? await loadRepos(c, user.githubId, GITHUB_DATA_FRESH_FOR_MS)
      : null;
    const featuredRepos = resolveFeaturedRepos(
      ids,
      available?.repos ?? [],
      alreadyChosen,
    );

    if (!featuredRepos) {
      return available?.source === "unavailable"
        ? c.json(
            {
              error: "GitHub could not be reached to check the repositories.",
              code: "github_unavailable",
            },
            503,
          )
        : c.json(
            {
              error: "Only your own public repositories can be featured.",
              code: "invalid_repos",
            },
            400,
          );
    }

    await saveProfile(database(c), user.userId, result.texts, featuredRepos, links);

    return c.json({ ok: true });
  });

  // What they already show on GitHub, to offer while they edit. Nothing is kept:
  // only what they choose and save goes on their page.
  app.get("/api/profile/links/suggestions", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    const cache = cacheStore();
    const cacheKey = `${new URL(c.req.url).origin}/__cache/github/links/v1/${user.githubId}`;

    try {
      const cached = await cache?.match(cacheKey);
      const kept: unknown = cached ? await cached.json() : null;

      if (Array.isArray(kept)) {
        return c.json({ links: pickLinks(kept) });
      }
    } catch {
      // A copy that cannot be read is the same as none.
    }

    // They are only an offer: without them the form works just the same.
    if (!(await mayAskGitHub(c, user))) {
      return c.json({ links: [] });
    }

    try {
      const links = pickLinks(
        await fetchGitHubLinks(
          { id: user.githubId, username: user.username },
          githubCredentials(),
        ),
      );

      await cache
        ?.put(
          cacheKey,
          new Response(JSON.stringify(links), {
            headers: {
              "Content-Type": "application/json",
              "Cache-Control": `public, max-age=${LINK_SUGGESTIONS_FRESH_FOR_SECONDS}`,
            },
          }),
        )
        .catch((cause: unknown) => {
          console.error("Failed to cache the links of a GitHub profile.", cause);
        });

      return c.json({ links });
    } catch (cause) {
      console.error("Failed to read the links of a GitHub profile.", cause);

      return c.json({ links: [] });
    }
  });

  app.get("/api/profiles/:slug", async (c) => {
    const found = await findPublicProfile(c);

    if (found instanceof Response) {
      return found;
    }

    const profile = await withCurrentUsername(c, found);
    const [{ repos, source, featuredRepos }, compliments] = await Promise.all([
      loadProfileRepos(c, profile),
      averageCompliments(database(c), profile.userId),
    ]);

    return c.json({
      profile: {
        slug: profile.slug,
        displayName: profile.displayName,
        gitkutBio: profile.gitkutBio,
        mood: profile.mood,
        currentlyHackingOn: profile.currentlyHackingOn,
        links: profile.links,
        theme: profile.theme,
        isPublic: profile.isPublic,
        whoCanWrite: profile.scrapsPolicy,
        locale: profile.locale,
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
        location: profile.location,
      },
      repos: repos.slice(0, RECENT_REPOS_LIMIT).map(serializeRepo),
      featuredRepos: featuredRepos.map(serializeRepo),
      // Null says the numbers are unknown, which is not the same as zero.
      repoStats: source === "unavailable" ? null : summarizeRepos(repos),
      compliments,
    });
  });

  // The image apps show for a shared link. The address carries ?v= so an edited
  // profile gets a new one; the version is not part of what is cached here.
  // The README of the owner's public .gitkut repository, as a list of allowed
  // elements. Only the owner can ask for a fresh read of GitHub.
  app.get("/api/profiles/:slug/readme", async (c) => {
    const found = await findPublicProfile(c);

    if (found instanceof Response) {
      return found;
    }

    const asksFresh = c.req.query("refresh") === "1";
    const viewer = asksFresh ? await findViewer(c) : null;

    if (asksFresh) {
      c.header("Cache-Control", "no-store");
    }

    // The owner turned it off: GitHub is not even asked.
    if (!found.showReadme) {
      return c.json({ readme: null });
    }

    const profile = await withCurrentUsername(c, found);

    // A name GitHub gave to someone else: nothing under it is this person's.
    if (profile.username.startsWith("-")) {
      return c.json({ readme: null });
    }

    const readme = await loadReadme({
      username: profile.username,
      cacheOrigin: new URL(c.req.url).origin,
      credentials: githubCredentials(),
      cache: cacheStore(),
      freshForMs: viewer?.userId === profile.userId ? freshnessWindow(c) : undefined,
      afterResponse: inBackground(c),
    });

    return c.json({ readme });
  });

  // Two pictures for the apps where a link is shared: the page of a person, and
  // the invite they send.
  app.on(
    "GET",
    ["card.png", "invite.png"].map((file) => `/api/profiles/:slug/${file}`),
    async (c) => {
      const profile = await findPublicProfile(c);

      if (profile instanceof Response) {
        return profile;
      }

      if (!dependencies.renderCard) {
        return c.json({ error: "Images are not available." }, 501);
      }

      const invite = c.req.path.endsWith("/invite.png");
      const featuredRepos = invite
        ? []
        : (await loadProfileRepos(c, profile)).featuredRepos;
      const card: ProfileCard = {
        slug: profile.slug,
        username: profile.username,
        name: profile.displayName ?? profile.name ?? profile.username,
        mood: invite ? "" : profile.mood,
        repos: featuredRepos.slice(0, CARD_REPOS).map((repo) => repo.name),
        since: /^\d{4}/.exec(profile.githubCreatedAt ?? "")?.[0] ?? null,
        locale: profile.locale ?? "en",
        avatarUrl: profile.avatarUrl,
        ...(invite ? { invite: true as const } : {}),
      };
      const image = await loadCardImage(card, {
        render: dependencies.renderCard,
        cache: cacheStore(),
        cacheOrigin: new URL(c.req.url).origin,
      });

      return c.body(image.image, 200, {
        "Content-Type": "image/png",
        // A drawing that went without its photo is kept briefly, so a later
        // request can show it once GitHub hands the photo over.
        "Cache-Control": `public, max-age=${
          image.complete ? 3600 : KEEP_INCOMPLETE_FOR_SECONDS
        }`,
      });
    },
  );

  // For a README. GitHub keeps its own copy for as long as the header allows.
  app.get("/api/profiles/:slug/badge.svg", async (c) => {
    const profile = await findPublicProfile(c);

    if (profile instanceof Response) {
      return profile;
    }

    if (!dependencies.fontMetrics) {
      return c.json({ error: "Images are not available." }, 501);
    }

    return c.body(
      buildSmallBadge(badgeLocale(c, profile), dependencies.fontMetrics()),
      200,
      BADGE_HEADERS,
    );
  });

  app.get("/api/profiles/:slug/badge-card.svg", async (c) => {
    const profile = await findPublicProfile(c);

    if (profile instanceof Response) {
      return profile;
    }

    const { fontMetrics } = dependencies;

    if (!fontMetrics) {
      return c.json({ error: "Images are not available." }, 501);
    }

    const badge: ProfileBadge = {
      slug: profile.slug,
      username: profile.username,
      name: profile.displayName ?? profile.name ?? profile.username,
      mood: profile.mood,
      locale: badgeLocale(c, profile),
      avatarUrl: profile.avatarUrl,
    };
    const image = await loadCardImage(badge, {
      render: async () => {
        const avatar = await loadAvatar(badge.avatarUrl, 168);

        return {
          image: new TextEncoder().encode(buildCardBadge(badge, avatar, fontMetrics())),
          complete: avatar !== null,
        };
      },
      cache: cacheStore(),
      cacheOrigin: new URL(c.req.url).origin,
      design: "badge-v1",
    });

    return c.body(image.image, 200, {
      ...BADGE_HEADERS,
      // Without the photo, the badge is kept briefly and tried again soon.
      "Cache-Control": `public, max-age=${
        image.complete ? 3600 : KEEP_INCOMPLETE_FOR_SECONDS
      }`,
    });
  });

  // The scraps the owner chose to show. GitHub is asked to check again sooner
  // than for the other badges, so a scrap that was deleted does not linger.
  app.get("/api/profiles/:slug/badge-scraps.svg", async (c) => {
    const profile = await findPublicProfile(c);

    if (profile instanceof Response) {
      return profile;
    }

    const { fontMetrics } = dependencies;

    if (!fontMetrics) {
      return c.json({ error: "Images are not available." }, 501);
    }

    const badge = {
      slug: profile.slug,
      locale: badgeLocale(c, profile),
      scraps: await listReadmeScraps(database(c), profile.userId),
    };
    const image = await loadCardImage(badge, {
      render: async () => {
        const avatars = await Promise.all(
          badge.scraps.map(({ avatarUrl }) =>
            avatarUrl
              ? loadAvatar(avatarUrl, badge.scraps.length > 1 ? 64 : 144)
              : null,
          ),
        );

        return {
          image: new TextEncoder().encode(
            buildScrapsBadge(badge, avatars, fontMetrics()),
          ),
          complete: badge.scraps.every(
            ({ avatarUrl }, index) => !avatarUrl || avatars[index] !== null,
          ),
        };
      },
      cache: cacheStore(),
      cacheOrigin: new URL(c.req.url).origin,
      design: "scraps-v1",
    });

    return c.body(image.image, 200, {
      ...BADGE_HEADERS,
      "Cache-Control": "public, max-age=600",
    });
  });

  app.get("/api/repos", async (c) => {
    const session = await authenticate(c);

    if (session instanceof Response) {
      return session;
    }

    const { repos } = await loadRepos(
      c,
      session.githubId,
      freshnessWindow(c),
      inBackground(c),
    );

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
      viewerId: (await findViewer(c))?.userId,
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

    const refusal = await refuseWhenBlocked(c, author, owner);

    if (refusal) {
      return refusal;
    }

    // The owner can keep their scrapbook for friends only. They can always
    // write on it themselves.
    if (
      owner.scrapsPolicy === "friends" &&
      owner.userId !== author.userId &&
      !(await areFriends(database(c), owner.userId, author.userId))
    ) {
      return c.json(
        {
          error: "Only friends of this person can write on their scrapbook.",
          code: "friends_only",
        },
        403,
      );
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
      replyTo: typeof body.replyTo === "string" ? body.replyTo : null,
    });

    if (!scrap) {
      // A racing write pushed the author past the limit between the check above
      // and the insert; answer just as that check would have.
      const retry = await scrapCooldownSeconds(database(c), author.userId);
      c.header("Retry-After", String(Math.max(retry, 1)));

      return c.json(
        {
          error: "You are writing scraps too fast. Try again in a moment.",
          code: "rate_limited",
        },
        429,
      );
    }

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

  // Sends a scrap to the moderators and stops showing it to whoever reported it.
  app.post("/api/scraps/:id/report", async (c) => {
    const reporter = await authenticate(c);

    if (reporter instanceof Response) {
      return reporter;
    }

    const { reason } = await readJsonBody(c);

    if (!isReportReason(reason)) {
      return c.json(
        { error: 'reason must be "spam", "abuse" or "other".', code: "invalid_reason" },
        400,
      );
    }

    const outcome = await reportScrap(database(c), {
      scrapId: c.req.param("id"),
      reporterId: reporter.userId,
      reason,
    });

    switch (outcome) {
      case "not_found":
        return c.json({ error: "Scrap was not found." }, 404);
      case "own_scrap":
        return c.json(
          { error: "You can delete your own scrap instead.", code: "own_scrap" },
          400,
        );
      case "rate_limited":
        c.header("Retry-After", "3600");

        return c.json(
          {
            error: "You have sent many reports today. Try again later.",
            code: "rate_limited",
          },
          429,
        );
      case "reported":
        logSecurityEvent("scrap_reported", { reason });

        return c.json({ ok: true }, 201);
    }
  });

  // The owner of a page chooses which scraps their README card shows.
  app.on(["POST", "DELETE"], "/api/scraps/:id/readme", async (c) => {
    const owner = await authenticate(c);

    if (owner instanceof Response) {
      return owner;
    }

    const shown = c.req.method === "POST";
    const outcome = await setReadmeScrap(database(c), {
      scrapId: c.req.param("id"),
      ownerId: owner.userId,
      shown,
    });

    if (outcome === "not_found") {
      return c.json({ error: "Scrap was not found." }, 404);
    }

    if (outcome === "full") {
      return c.json(
        {
          error: `The card holds ${README_SCRAPS} scraps. Take one off first.`,
          code: "readme_full",
        },
        409,
      );
    }

    return c.json({ onReadme: shown });
  });

  app.get("/api/blocks", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    return c.json({ blocked: await listBlocked(database(c), user.userId) });
  });

  // Blocks and unblocks by username, not by page: it has to work for someone
  // whose page is private too.
  app.on(["POST", "DELETE"], "/api/blocks/:username", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    const otherId = await findUserIdByUsername(database(c), c.req.param("username"));

    if (!otherId) {
      return c.json({ error: "This person is not on Gitkut." }, 404);
    }

    if (otherId === user.userId) {
      return c.json({ error: "You cannot block yourself.", code: "self" }, 400);
    }

    const blocking = c.req.method === "POST";

    await (blocking ? blockUser : unblockUser)(database(c), user.userId, otherId);

    return c.json({ blocked: blocking });
  });

  // A file with everything Gitkut keeps about whoever asks.
  app.get("/api/account/export", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    const data = await exportAccount(database(c), user.userId);

    return c.body(JSON.stringify(data, null, 2), 200, {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="gitkut-${user.slug}.json"`,
      "Cache-Control": "private, no-store",
    });
  });

  // Deletes the account for good. The username has to come along, so nothing
  // but a deliberate request gets here.
  app.delete("/api/account", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    const { confirm } = await readJsonBody(c);

    if (
      typeof confirm !== "string" ||
      confirm.trim().toLowerCase() !== user.username.toLowerCase()
    ) {
      return c.json(
        {
          error: "confirm must be your username.",
          code: "not_confirmed",
        },
        400,
      );
    }

    await deleteAccount(database(c), user.userId);
    expireSessionCookies(c, config);
    logSecurityEvent("account_deleted");

    return c.json({ ok: true });
  });

  app.get("/api/moderation/reports", async (c) => {
    const moderator = await authenticateModerator(c);

    if (moderator instanceof Response) {
      return moderator;
    }

    const [reports, testimonials, news] = await Promise.all([
      listReportedScraps(database(c)),
      listReportedTestimonials(database(c)),
      listReportedNews(database(c)),
    ]);

    return c.json({ reports, testimonials, news });
  });

  app.post("/api/moderation/:kind{scraps|testimonials|news}/:id", async (c) => {
    const moderator = await authenticateModerator(c);

    if (moderator instanceof Response) {
      return moderator;
    }

    const { action } = await readJsonBody(c);

    if (action !== "remove" && action !== "keep") {
      return c.json(
        { error: 'action must be "remove" or "keep".', code: "invalid_action" },
        400,
      );
    }

    const kind = c.req.param("kind");
    const resolve =
      kind === "scraps"
        ? resolveReports
        : kind === "news"
          ? resolveNewsReports
          : resolveTestimonialReports;
    const resolved = await resolve(database(c), c.req.param("id"), action);

    if (!resolved) {
      return c.json({ error: "There is no open report about this." }, 404);
    }

    logSecurityEvent("report_resolved", { action });

    return c.json({ ok: true });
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

  app.post("/api/scrapbook/settings", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    const { whoCanWrite } = await readJsonBody(c);

    if (whoCanWrite !== "anyone" && whoCanWrite !== "friends") {
      return c.json(
        {
          error: 'whoCanWrite must be "anyone" or "friends".',
          code: "invalid_setting",
        },
        400,
      );
    }

    await setScrapsPolicy(database(c), user.userId, whoCanWrite);

    return c.json({ whoCanWrite });
  });

  // Whether the README of the owner's .gitkut repository shows on their page.
  app.post("/api/profile/readme", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    const { show } = await readJsonBody(c);

    if (typeof show !== "boolean") {
      return c.json(
        { error: "show must be true or false.", code: "invalid_setting" },
        400,
      );
    }

    await setShowReadme(database(c), user.userId, show);

    return c.json({ showReadme: show });
  });

  // Remembers the language of the signed-in person, for the image of their page.
  app.post("/api/profile/language", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    const { locale } = await readJsonBody(c);

    if (!isProfileLocale(locale)) {
      return c.json(
        { error: 'locale must be "en" or "pt-BR".', code: "invalid_setting" },
        400,
      );
    }

    if (locale !== user.locale) {
      await setProfileLocale(database(c), user.userId, locale);
    }

    return c.json({ locale });
  });

  // Anyone can see who someone's friends are, as on the profile itself.
  // Friends whose own profile is private are left out.
  app.get("/api/profiles/:slug/friends", async (c) => {
    const owner = await findPublicProfile(c);

    if (owner instanceof Response) {
      return owner;
    }

    const page = positiveInteger(c.req.query("page")) ?? 1;
    const pageSize = Math.min(
      positiveInteger(c.req.query("limit")) ?? FRIENDS_PAGE_SIZE,
      FRIENDS_MAX_PAGE_SIZE,
    );
    const { friends, total } = await listFriends(database(c), owner.userId, {
      page,
      pageSize,
      publicOnly: true,
    });

    return c.json({ friends, page, pageSize, total });
  });

  // Where the signed-in person stands with the owner of a profile, and the
  // friends they share.
  app.get("/api/profiles/:slug/friendship", async (c) => {
    const viewer = await authenticate(c);

    if (viewer instanceof Response) {
      return viewer;
    }

    const owner = await findPublicProfile(c);

    if (owner instanceof Response) {
      return owner;
    }

    const { blocking } = await findBlocks(database(c), viewer.userId, owner.userId);
    const { relation, since } = blocking
      ? { relation: "blocked" as const, since: null }
      : await getRelation(database(c), viewer.userId, owner.userId);
    // What the viewer said about the owner, which nobody else is told.
    const compliments =
      relation === "friends"
        ? await findGivenCompliments(database(c), viewer.userId, owner.userId)
        : null;
    const inCommon =
      relation === "self"
        ? { friends: [], total: 0 }
        : await friendsInCommon(
            database(c),
            viewer.userId,
            owner.userId,
            IN_COMMON_LIMIT,
          );

    return c.json({ relation, since, inCommon, compliments });
  });

  // Asks the owner of a profile to be friends, or accepts their request when
  // they asked first.
  app.post("/api/profiles/:slug/friendship", async (c) => {
    const viewer = await authenticate(c);

    if (viewer instanceof Response) {
      return viewer;
    }

    const owner = await findPublicProfile(c);

    if (owner instanceof Response) {
      return owner;
    }

    if (owner.userId === viewer.userId) {
      return c.json(
        { error: "You cannot be friends with yourself.", code: "self" },
        400,
      );
    }

    const refusal = await refuseWhenBlocked(c, viewer, owner);

    if (refusal) {
      return refusal;
    }

    // Only a brand new request counts toward the daily limit.
    if (!(await findFriendship(database(c), viewer.userId, owner.userId))) {
      const cooldown = await friendRequestCooldownSeconds(database(c), viewer.userId);

      if (cooldown > 0) {
        c.header("Retry-After", String(cooldown));

        return c.json(
          {
            error: "You have sent many friend requests today. Try again later.",
            code: "rate_limited",
          },
          429,
        );
      }
    }

    const { relation, since, requested, limited } = await requestFriendship(
      database(c),
      viewer.userId,
      owner.userId,
    );

    if (limited) {
      // A racing request used up the daily allowance between the check above
      // and the insert; answer just as that check would have.
      const cooldown = await friendRequestCooldownSeconds(database(c), viewer.userId);
      c.header("Retry-After", String(Math.max(cooldown, 1)));

      return c.json(
        {
          error: "You have sent many friend requests today. Try again later.",
          code: "rate_limited",
        },
        429,
      );
    }

    return c.json({ relation, since }, requested ? 201 : 200);
  });

  // Cancels a request the viewer sent, ends a friendship, or ignores a
  // request the viewer received. Nobody is told.
  app.delete("/api/profiles/:slug/friendship", async (c) => {
    const viewer = await authenticate(c);

    if (viewer instanceof Response) {
      return viewer;
    }

    const owner = await findPublicProfile(c);

    if (owner instanceof Response) {
      return owner;
    }

    if (owner.userId === viewer.userId) {
      return c.json(
        { error: "You cannot be friends with yourself.", code: "self" },
        400,
      );
    }

    return c.json(await removeFriendship(database(c), viewer.userId, owner.userId));
  });

  // One friend says what they think of another, all three qualities at once.
  app.post("/api/profiles/:slug/compliments", async (c) => {
    const viewer = await authenticate(c);

    if (viewer instanceof Response) {
      return viewer;
    }

    const owner = await findPublicProfile(c);

    if (owner instanceof Response) {
      return owner;
    }

    const given = parseCompliments(await readJsonBody(c));

    if (!given) {
      return c.json(
        { error: "Each compliment goes from 0 to 3.", code: "invalid_compliments" },
        400,
      );
    }

    if (!(await giveCompliments(database(c), viewer.userId, owner.userId, given))) {
      return c.json(
        { error: "Only friends can leave compliments.", code: "friends_only" },
        403,
      );
    }

    return c.json({
      given,
      received: await averageCompliments(database(c), owner.userId),
    });
  });

  // Only what the owner accepted: the others are between the two people.
  app.get("/api/profiles/:slug/testimonials", async (c) => {
    const owner = await findPublicProfile(c);

    if (owner instanceof Response) {
      return owner;
    }

    const page = positiveInteger(c.req.query("page")) ?? 1;
    const pageSize = Math.min(
      positiveInteger(c.req.query("limit")) ?? TESTIMONIALS_PAGE_SIZE,
      TESTIMONIALS_MAX_PAGE_SIZE,
    );
    const { testimonials, total } = await listTestimonials(database(c), owner.userId, {
      page,
      pageSize,
      viewerId: (await findViewer(c))?.userId,
    });

    return c.json({ testimonials, page, pageSize, total });
  });

  // What someone needs to write about a friend: what they had written before and
  // the last scrap between the two.
  app.get("/api/profiles/:slug/testimonial", async (c) => {
    const viewer = await authenticate(c);

    if (viewer instanceof Response) {
      return viewer;
    }

    const owner = await findPublicProfile(c);

    if (owner instanceof Response) {
      return owner;
    }

    const [testimonial, lastScrap] = await Promise.all([
      findWrittenTestimonial(database(c), viewer.userId, owner.userId),
      findLastScrapBetween(database(c), viewer.userId, owner.userId),
    ]);

    return c.json({ testimonial, lastScrap });
  });

  app.post("/api/profiles/:slug/testimonial", async (c) => {
    const author = await authenticate(c);

    if (author instanceof Response) {
      return author;
    }

    const owner = await findPublicProfile(c);

    if (owner instanceof Response) {
      return owner;
    }

    const message = normalizeTestimonial((await readJsonBody(c)).message);

    if (!message) {
      return c.json(
        {
          error: `A testimonial needs between 1 and ${TESTIMONIAL_MAX_LENGTH} characters.`,
          code: "invalid_message",
        },
        400,
      );
    }

    if (!(await writeTestimonial(database(c), author.userId, owner.userId, message))) {
      return c.json(
        { error: "Only friends can write testimonials.", code: "friends_only" },
        403,
      );
    }

    return c.json({ ok: true }, 201);
  });

  app.get("/api/testimonials", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    return c.json(await listOwnTestimonials(database(c), user.userId));
  });

  // Accepting says which text was read, through when it was written.
  app.post("/api/testimonials/:id/accept", async (c) => {
    const owner = await authenticate(c);

    if (owner instanceof Response) {
      return owner;
    }

    const { writtenAt } = await readJsonBody(c);
    const outcome = await acceptTestimonial(database(c), {
      id: c.req.param("id"),
      ownerId: owner.userId,
      writtenAt: typeof writtenAt === "string" ? writtenAt : "",
    });

    if (outcome === "changed") {
      return c.json(
        { error: "The text has changed. Read it again.", code: "changed" },
        409,
      );
    }

    return outcome === "accepted"
      ? c.json({ ok: true })
      : c.json({ error: "Testimonial was not found." }, 404);
  });

  // The owner of the page declines it; the author deletes it.
  app.post("/api/testimonials/:id/decline", async (c) => {
    const owner = await authenticate(c);

    if (owner instanceof Response) {
      return owner;
    }

    return (await declineTestimonial(database(c), c.req.param("id"), owner.userId))
      ? c.json({ ok: true })
      : c.json({ error: "Testimonial was not found." }, 404);
  });

  app.delete("/api/testimonials/:id", async (c) => {
    const author = await authenticate(c);

    if (author instanceof Response) {
      return author;
    }

    return (await deleteTestimonial(database(c), c.req.param("id"), author.userId))
      ? c.json({ ok: true })
      : c.json({ error: "Testimonial was not found." }, 404);
  });

  app.post("/api/testimonials/:id/report", async (c) => {
    const reporter = await authenticate(c);

    if (reporter instanceof Response) {
      return reporter;
    }

    const { reason } = await readJsonBody(c);

    if (!isReportReason(reason)) {
      return c.json(
        { error: 'reason must be "spam", "abuse" or "other".', code: "invalid_reason" },
        400,
      );
    }

    const outcome = await reportTestimonial(database(c), {
      id: c.req.param("id"),
      reporterId: reporter.userId,
      reason,
    });

    switch (outcome) {
      case "not_found":
        return c.json({ error: "Testimonial was not found." }, 404);
      case "own":
        return c.json({ error: "You can delete your own instead.", code: "own" }, 400);
      case "rate_limited":
        c.header("Retry-After", "3600");

        return c.json(
          {
            error: "You have sent many reports today. Try again later.",
            code: "rate_limited",
          },
          429,
        );
      case "reported":
        logSecurityEvent("testimonial_reported", { reason });

        return c.json({ ok: true }, 201);
    }
  });

  app.get("/api/friends", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    const page = positiveInteger(c.req.query("page")) ?? 1;
    const pageSize = Math.min(
      positiveInteger(c.req.query("limit")) ?? FRIENDS_PAGE_SIZE,
      FRIENDS_MAX_PAGE_SIZE,
    );
    const { friends, total } = await listFriends(database(c), user.userId, {
      page,
      pageSize,
      publicOnly: false,
    });

    return c.json({ friends, page, pageSize, total });
  });

  app.get("/api/friends/requests", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    return c.json({ requests: await listIncomingRequests(database(c), user.userId) });
  });

  app.get("/api/friends/requests/sent", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    return c.json(await listSentRequests(database(c), user.userId));
  });

  // People to add, found through GitHub: who the user follows there and who
  // follows them. Nothing else is used to pick them, and each one says why it
  // is there.
  app.get("/api/friends/suggestions", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    const follows = await loadGitHubFollows({
      username: user.username,
      cacheOrigin: new URL(c.req.url).origin,
      credentials: {
        clientId: config.githubClientId,
        clientSecret: config.githubClientSecret,
      },
      cache: cacheStore(),
      afterResponse: inBackground(c),
    });
    const [suggestions, followingOnGitkut] = await Promise.all([
      findSuggestions(database(c), user.userId, follows),
      countGitkutUsersAmong(database(c), follows.following),
    ]);

    return c.json({
      suggestions: suggestions
        .slice(0, SUGGESTIONS_LIMIT)
        .map(({ githubId: _githubId, ...suggestion }) => suggestion),
      total: suggestions.length,
      followingNotOnGitkut: Math.max(0, user.following - followingOnGitkut),
      unavailable: follows.source === "unavailable",
    });
  });

  // What the user's friends told them about their projects, and what they told.
  app.get("/api/news", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    return c.json(await listNews(database(c), user.userId));
  });

  app.post("/api/news", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    const body = await readJsonBody(c);
    const message = normalizeNewsMessage(body.message);

    if (!message) {
      return c.json(
        {
          error: `News need between 1 and ${NEWS_MAX_LENGTH} characters.`,
          code: "invalid_message",
        },
        400,
      );
    }

    const { repos, source } = await loadRepos(
      c,
      user.githubId,
      GITHUB_DATA_FRESH_FOR_MS,
    );
    const repo = repos.find(({ id }) => id === body.repoId);

    if (!repo) {
      return source === "unavailable"
        ? c.json(
            {
              error: "GitHub could not be reached to check the repository.",
              code: "github_unavailable",
            },
            503,
          )
        : c.json(
            {
              error: "Only your own public repositories can be news.",
              code: "invalid_repo",
            },
            400,
          );
    }

    return (await tellNews(database(c), user.userId, repo, message))
      ? c.json({ ok: true }, 201)
      : c.json(
          { error: "You can tell your friends one thing a week.", code: "too_soon" },
          429,
        );
  });

  // Only the text can change.
  app.post("/api/news/:id", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    const message = normalizeNewsMessage((await readJsonBody(c)).message);

    if (!message) {
      return c.json(
        {
          error: `News need between 1 and ${NEWS_MAX_LENGTH} characters.`,
          code: "invalid_message",
        },
        400,
      );
    }

    const edited = await editNews(database(c), {
      id: c.req.param("id"),
      userId: user.userId,
      message,
    });

    return edited
      ? c.json({ ok: true })
      : c.json({ error: "News was not found." }, 404);
  });

  // On someone's page, for them and their friends. Anyone else gets the same
  // answer as when there is none.
  app.get("/api/profiles/:slug/news", async (c) => {
    const owner = await findPublicProfile(c);

    if (owner instanceof Response) {
      return owner;
    }

    const viewer = await findViewer(c);

    return c.json({
      news: viewer ? await findNewsOf(database(c), owner.userId, viewer.userId) : null,
    });
  });

  app.delete("/api/news", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    await deleteNews(database(c), user.userId);

    return c.json({ ok: true });
  });

  // Sends it to the moderators and stops showing it to whoever reported it.
  app.post("/api/news/:id/report", async (c) => {
    const reporter = await authenticate(c);

    if (reporter instanceof Response) {
      return reporter;
    }

    const { reason } = await readJsonBody(c);

    if (!isReportReason(reason)) {
      return c.json(
        { error: 'reason must be "spam", "abuse" or "other".', code: "invalid_reason" },
        400,
      );
    }

    const outcome = await reportNews(database(c), {
      id: c.req.param("id"),
      reporterId: reporter.userId,
      reason,
    });

    switch (outcome) {
      case "not_found":
        return c.json({ error: "News was not found." }, 404);
      case "own":
        return c.json({ error: "You can delete your own instead.", code: "own" }, 400);
      case "rate_limited":
        c.header("Retry-After", "3600");

        return c.json(
          {
            error: "You have sent many reports today. Try again later.",
            code: "rate_limited",
          },
          429,
        );
      case "reported":
        logSecurityEvent("news_reported", { reason });

        return c.json({ ok: true }, 201);
    }
  });

  app.get("/api/invites", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    return c.json({ invites: await listInvites(database(c), user.userId) });
  });

  // Invites a GitHub account that is not on Gitkut. Nothing is sent to that
  // person: whoever invites them passes the link on.
  app.post("/api/invites", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    const body = await readJsonBody(c);
    const username = typeof body.username === "string" ? body.username.trim() : "";

    if (!GITHUB_USERNAME.test(username)) {
      return c.json(
        { error: "That is not a GitHub username.", code: "invalid_username" },
        400,
      );
    }

    if (username.toLowerCase() === user.username.toLowerCase()) {
      return c.json({ error: "You cannot invite yourself.", code: "self" }, 400);
    }

    const cooldown = await friendRequestCooldownSeconds(database(c), user.userId);

    if (cooldown > 0) {
      c.header("Retry-After", String(cooldown));

      return c.json(
        {
          error: "You have invited many people today. Try again later.",
          code: "rate_limited",
        },
        429,
      );
    }

    if (!(await mayAskGitHub(c, user))) {
      c.header("Retry-After", "60");

      return c.json(
        { error: "Too many requests. Try again in a minute.", code: "rate_limited" },
        429,
      );
    }

    let account: GitHubAccount | null;

    try {
      account = await fetchGitHubAccount(username, githubCredentials());
    } catch (cause) {
      console.error("Failed to look up an invited account.", cause);

      return c.json(
        { error: "GitHub did not answer.", code: "github_unavailable" },
        502,
      );
    }

    // Organizations and bots cannot sign in.
    if (!account || account.type !== "User") {
      return c.json(
        { error: "No such person on GitHub.", code: "account_not_found" },
        404,
      );
    }

    const existing = await findGitkutProfileByGitHubId(database(c), account.id);

    if (existing) {
      return c.json({ status: "already_here", slug: existing.slug });
    }

    const { blocking } = await findBlocks(
      database(c),
      user.userId,
      getGitkutUserId(account.id),
    );

    if (blocking) {
      return c.json({ error: "You blocked this person.", code: "blocked" }, 403);
    }

    const outcome = await createInvite(database(c), user.userId, account);

    if (outcome === "full") {
      return c.json(
        {
          error: `You have ${OPEN_INVITES_LIMIT} open invites. Cancel one first.`,
          code: "invites_full",
        },
        409,
      );
    }

    return c.json(
      { status: "invited", username: account.login },
      outcome === "created" ? 201 : 200,
    );
  });

  app.delete("/api/invites/:username", async (c) => {
    const user = await authenticate(c);

    if (user instanceof Response) {
      return user;
    }

    await cancelInvite(database(c), user.userId, c.req.param("username"));

    return c.json({ ok: true });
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

  /** The signed-in person, or null, for answers that anyone may read. */
  async function findViewer(c: Context<AppEnv>): Promise<GitkutProfileRecord | null> {
    const sessionId = getCookie(c, SESSION_COOKIE);

    return sessionId ? findGitkutProfileBySessionId(c.env.DB, sessionId) : null;
  }

  function isModerator(profile: GitkutProfileRecord): boolean {
    return config.moderatorGitHubIds.includes(profile.githubId);
  }

  // To anyone else these routes look like they do not exist.
  async function authenticateModerator(
    c: Context<AppEnv>,
  ): Promise<GitkutProfileRecord | Response> {
    const user = await authenticate(c);

    if (user instanceof Response || isModerator(user)) {
      return user;
    }

    logSecurityEvent("moderation_refused");

    return c.json({ error: "Not found." }, 404);
  }

  // Between two people where one blocked the other, nothing new can start. The
  // one who was blocked is refused without being told why.
  async function refuseWhenBlocked(
    c: Context<AppEnv>,
    actor: GitkutProfileRecord,
    owner: GitkutProfileRecord,
  ): Promise<Response | null> {
    const { blocking, blockedBy } = await findBlocks(
      database(c),
      actor.userId,
      owner.userId,
    );

    if (blocking) {
      return c.json({ error: "You blocked this person.", code: "blocked" }, 403);
    }

    return blockedBy
      ? c.json({ error: "You cannot do this here.", code: "not_allowed" }, 403)
      : null;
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

    const profile = await findViewer(c);

    if (profile) {
      return profile;
    }

    if (sessionId || getCookie(c, LEGACY_TOKEN_COOKIE)) {
      expireSessionCookies(c, config);
    }

    return c.json({ error: "User is not authenticated." }, 401);
  }

  // The GitHub fields of a user are a copy kept in D1. An old copy is served as
  // it is and renewed after the response; only a very old one, or someone asking
  // for fresh data, is worth the wait. If GitHub cannot be reached, the copy we
  // have is still a good answer.
  async function withFreshGitHubData(
    c: Context<AppEnv>,
    profile: GitkutProfileRecord,
  ): Promise<GitkutProfileRecord> {
    const syncedAt = Date.parse(profile.githubSyncedAt);
    const age = Number.isFinite(syncedAt) ? Date.now() - syncedAt : Infinity;

    if (age < freshnessWindow(c)) {
      return profile;
    }

    const renewal = renewGitHubUser(database(c), profile);
    const afterResponse = age < SERVE_STALE_FOR_MS ? inBackground(c) : undefined;

    if (afterResponse) {
      afterResponse(renewal);

      return profile;
    }

    return (await renewal)
      ? ((await findGitkutProfileByGitHubId(database(c), profile.githubId)) ?? profile)
      : profile;
  }

  // The README of a page is read from GitHub by username, and GitHub hands a
  // username on once its owner renames the account or leaves. So a page whose
  // owner has not come by for a day has its username checked against the
  // account's id, which never changes, before anything is read under it.
  async function withCurrentUsername(
    c: Context<AppEnv>,
    profile: GitkutProfileRecord,
  ): Promise<GitkutProfileRecord> {
    const syncedAt = Date.parse(profile.githubSyncedAt);

    if (Number.isFinite(syncedAt) && Date.now() - syncedAt < SERVE_STALE_FOR_MS) {
      return profile;
    }

    return (await renewGitHubUser(database(c), profile))
      ? ((await findGitkutProfileByGitHubId(database(c), profile.githubId)) ?? profile)
      : profile;
  }

  /** Says whether it worked. Never throws. */
  async function renewGitHubUser(
    db: D1Database,
    profile: GitkutProfileRecord,
  ): Promise<boolean> {
    try {
      const fresh = await fetchGitHubUserById(profile.githubId, githubCredentials());

      if (fresh.login.toLowerCase() !== profile.username.toLowerCase()) {
        await releaseUsername(db, fresh);
      }

      await updateGitHubUser(db, fresh);

      return true;
    } catch (cause) {
      if (cause instanceof GitHubRequestError && cause.status === 404) {
        return settleMissingAccount(db, profile);
      }

      // Whose data it was is left out: the logs say what failed, never for whom.
      console.error("Failed to refresh the GitHub data of a user.", {
        error: cause instanceof Error ? cause.message : String(cause),
      });

      return false;
    }
  }

  // One username never stands for two people here. Whoever still carries, in
  // our copy, the name GitHub now gives to this account is renewed by id first;
  // if GitHub cannot say what they are called now, the name is taken from them.
  async function releaseUsername(
    db: D1Database,
    account: { id: number; login: string },
    depth = 0,
  ): Promise<void> {
    for (const holderId of await findOtherHoldersOfUsername(
      db,
      account.login,
      account.id,
    )) {
      // Their new name may in turn be on someone else's copy; two steps is as
      // far as that is followed.
      const fresh =
        depth < 2
          ? await fetchGitHubUserById(holderId, githubCredentials()).catch(() => null)
          : null;

      if (fresh && fresh.login.toLowerCase() !== account.login.toLowerCase()) {
        await releaseUsername(db, fresh, depth + 1);
        await updateGitHubUser(db, fresh);
      } else {
        await vacateUsername(db, holderId);
      }
    }
  }

  // GitHub no longer shows this account: it was deleted, or GitHub hid it. The
  // page stays as it is, unless its username now belongs to someone else, whose
  // README must not show here. Says whether it could tell. Never throws.
  async function settleMissingAccount(
    db: D1Database,
    profile: GitkutProfileRecord,
  ): Promise<boolean> {
    try {
      const holder = profile.username.startsWith("-")
        ? null
        : await fetchGitHubAccount(profile.username, githubCredentials());

      if (holder && holder.id !== profile.githubId) {
        await vacateUsername(db, profile.githubId);
      } else {
        // Nothing to copy, but it was checked: tomorrow is soon enough to ask again.
        await touchGitHubUser(db, profile.githubId);
      }

      return true;
    } catch (cause) {
      console.error("Failed to check who holds a GitHub username.", {
        error: cause instanceof Error ? cause.message : String(cause),
      });

      return false;
    }
  }

  function githubCredentials() {
    return {
      clientId: config.githubClientId,
      clientSecret: config.githubClientSecret,
    };
  }

  // Reading GitHub for someone spends a budget the whole site shares, so each
  // account gets only so much of it a minute.
  async function mayAskGitHub(
    c: Context<AppEnv>,
    user: GitkutProfileRecord,
  ): Promise<boolean> {
    const limiter = c.env?.GITHUB_LIMITER;

    if (!limiter) {
      return true;
    }

    const { success } = await limiter.limit({ key: user.userId });

    if (!success) {
      logSecurityEvent("github_reads_limited", { route: routeOf(c) });
    }

    return success;
  }

  // A README has its own language, so its badges can differ from the profile.
  function badgeLocale(c: Context<AppEnv>, profile: GitkutProfileRecord) {
    const asked = c.req.query("lang");

    return isProfileLocale(asked) ? asked : (profile.locale ?? "en");
  }

  async function loadProfileRepos(c: Context<AppEnv>, profile: GitkutProfileRecord) {
    const [{ repos, source }, chosen] = await Promise.all([
      loadRepos(c, profile.githubId, GITHUB_DATA_FRESH_FOR_MS, inBackground(c)),
      listFeaturedRepos(database(c), profile.userId),
    ]);
    // Chosen repositories that were deleted or made private are left out.
    const featuredRepos = chosen.flatMap(
      ({ id }) => repos.find((repo) => repo.id === id) ?? [],
    );

    return { repos, source, featuredRepos };
  }

  function cacheStore(): RepoCacheStore | null {
    return dependencies.repoCache === undefined
      ? getDefaultRepoCache()
      : dependencies.repoCache;
  }

  async function loadRepos(
    c: Context<AppEnv>,
    githubId: number,
    freshForMs: number,
    afterResponse?: AfterResponse,
  ): Promise<PublicReposResult> {
    return loadPublicRepos({
      githubId,
      cacheOrigin: new URL(c.req.url).origin,
      credentials: githubCredentials(),
      cache: cacheStore(),
      freshForMs,
      afterResponse,
    });
  }

  return app;
}

/** For the Worker's logs. Never pass who did it or what they wrote. */
function logSecurityEvent(event: string, details: Record<string, string> = {}) {
  console.warn(JSON.stringify({ event, ...details }));
}

/**
 * The route a request is for, as it is declared: `/api/blocks/:username`, never
 * the address itself, which can name a person.
 */
function routeOf(c: Context<AppEnv>): string {
  return (
    matchedRoutes(c)
      .map((route) => route.path)
      .filter((path) => !path.endsWith("*"))
      .at(-1) ?? "unknown"
  );
}

/**
 * Where a visit came from, as far as the browser says: one of our own pages,
 * somewhere else (another site, a link in an app, the address bar), or unknown
 * for the browsers that say nothing.
 */
function cameFrom(
  c: Context<AppEnv>,
  config: GitkutConfig,
): "ours" | "elsewhere" | "unknown" {
  const site = c.req.header("sec-fetch-site");

  if (site) {
    return site === "same-origin" || site === "same-site" ? "ours" : "elsewhere";
  }

  const referer = c.req.header("referer");

  if (!referer) {
    return "unknown";
  }

  try {
    return config.corsAllowedOrigins.includes(new URL(referer).origin)
      ? "ours"
      : "elsewhere";
  } catch {
    return "elsewhere";
  }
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

/**
 * How to go on after the response, or nothing when the caller should wait: the
 * Refresh button asks for fresh data, and outside a Worker nothing outlives it.
 */
function inBackground(c: Context<AppEnv>): AfterResponse | undefined {
  if (c.req.query("refresh") === "1") {
    return undefined;
  }

  try {
    const context = c.executionCtx;

    return (task) => context.waitUntil(task);
  } catch {
    return undefined;
  }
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
    siteUrl: normalizeLink(repo.homepage),
    description: repo.description,
    language: repo.language,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    isFork: repo.fork,
    updatedAt: repo.updated_at,
  };
}
