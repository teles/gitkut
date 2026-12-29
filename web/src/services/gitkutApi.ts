import type {
  FriendRelation,
  GitkutBlockedPerson,
  GitkutEditableProfile,
  GitkutFriend,
  GitkutCompliments,
  GitkutFriendPage,
  GitkutFriendRequest,
  GitkutFriendship,
  GitkutFriendSuggestion,
  GitkutFriendSuggestions,
  GitkutInvite,
  GitkutMe,
  GitkutNews,
  GitkutNewsItem,
  GitkutOwnTestimonials,
  GitkutProfile,
  GitkutProfileDraft,
  GitkutPublicProfile,
  GitkutReadme,
  GitkutRepo,
  GitkutReport,
  GitkutRepoStats,
  GitkutScrap,
  GitkutSentRequests,
  GitkutScrapPage,
  GitkutTestimonial,
  GitkutTestimonialDraft,
  GitkutTestimonialPage,
  GitkutUser,
  ReadmeNode,
  ReportReason,
  WhoCanWrite,
} from "../types/gitkut";
import { isLocale, type Locale } from "../i18n";
import { NO_COMPLIMENTS } from "../utils/compliments";
import { getRepoStats } from "../utils/gitkutDisplay";

const DEFAULT_API_URL = "http://localhost:8787";

export class GitkutApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    /** The machine-readable reason the API gave, such as `rate_limited`. */
    public readonly code?: string,
  ) {
    super(message);
    this.name = "GitkutApiError";
  }
}

export class GitkutUnauthorizedError extends GitkutApiError {
  constructor() {
    super("User is not authenticated.", 401);
    this.name = "GitkutUnauthorizedError";
  }
}

type SessionRequest = {
  apiUrl?: string;
  /** Headers to pass along: the visitor's cookie while rendering on the server. */
  headers?: Record<string, string>;
  /** Ask the API to read GitHub again instead of answering from its copy. */
  refresh?: boolean;
};

/** Where signing in starts. `invitedBy` is the address of whoever invited. */
export function getGitHubLoginUrl(apiUrl?: string, invitedBy?: string) {
  const url = `${resolveApiUrl(apiUrl)}/auth/github`;

  return invitedBy ? `${url}?invite=${encodeURIComponent(invitedBy)}` : url;
}

/** The signed-in user, or null when nobody is signed in. */
export async function getMe(options: SessionRequest = {}): Promise<GitkutMe | null> {
  const data = await requestJson<unknown>("/api/me", {
    apiUrl: options.apiUrl,
    headers: options.headers,
    query: options.refresh ? { refresh: "1" } : undefined,
    allowUnauthorized: true,
  });

  if (data === null) {
    return null;
  }

  const me = toGitkutMe(data);

  if (!me) {
    throw new GitkutApiError("Invalid response while loading the profile.");
  }

  return me;
}

export async function getRepos(options: SessionRequest = {}): Promise<GitkutRepo[]> {
  const data = await requestJson<unknown>("/api/repos", {
    apiUrl: options.apiUrl,
    headers: options.headers,
    query: options.refresh ? { refresh: "1" } : undefined,
  });

  if (!Array.isArray(data) || !data.every(isGitkutRepo)) {
    throw new GitkutApiError("Invalid response while loading repositories.");
  }

  return data;
}

export async function getPublicProfile(
  slug: string,
  apiUrl?: string,
): Promise<GitkutPublicProfile> {
  const data = await requestJson<unknown>(`/api/profiles/${encodeURIComponent(slug)}`, {
    apiUrl,
  });

  if (!isGitkutPublicProfile(data)) {
    throw new GitkutApiError("Invalid response while loading public profile.");
  }

  // An API one release behind sends none of these.
  const { compliments, featuredRepos, repoStats } = data as Record<string, unknown>;

  return {
    ...data,
    compliments: isCompliments(compliments) ? compliments : NO_COMPLIMENTS,
    featuredRepos:
      Array.isArray(featuredRepos) && featuredRepos.every(isGitkutRepo)
        ? featuredRepos
        : [],
    repoStats:
      repoStats === null || isGitkutRepoStats(repoStats)
        ? repoStats
        : getRepoStats(data.repos, data.user.publicRepos),
  };
}

/** The signed-in person's own profile, as the edit page needs it. */
export async function getEditableProfile(
  options: SessionRequest = {},
): Promise<GitkutEditableProfile> {
  const data = await requestJson<unknown>("/api/profile", {
    apiUrl: options.apiUrl,
    headers: options.headers,
  });

  if (
    !isRecord(data) ||
    typeof data.slug !== "string" ||
    typeof data.username !== "string" ||
    typeof data.avatarUrl !== "string" ||
    typeof data.followers !== "number" ||
    typeof data.publicRepos !== "number" ||
    typeof data.mood !== "string" ||
    !isStringOrNull(data.location) ||
    !isStringOrNull(data.name) ||
    !isStringOrNull(data.githubBio) ||
    !isStringOrNull(data.displayName) ||
    !isStringOrNull(data.gitkutBio) ||
    !isStringOrNull(data.currentlyHackingOn) ||
    // Required: without it, saving would erase the repositories already chosen.
    !Array.isArray(data.featuredRepos) ||
    !data.featuredRepos.every(isFeaturedRepo)
  ) {
    throw new GitkutApiError("Invalid response while loading your profile.");
  }

  return {
    slug: data.slug,
    username: data.username,
    avatarUrl: data.avatarUrl,
    followers: data.followers,
    publicRepos: data.publicRepos,
    location: data.location,
    githubName: data.name,
    githubBio: data.githubBio,
    displayName: data.displayName,
    bio: data.gitkutBio,
    mood: data.mood,
    currentlyHackingOn: data.currentlyHackingOn,
    featuredRepos: data.featuredRepos.map(({ id, name }) => ({ id, name })),
    // An API one release behind sends none, and ignores the ones it is sent.
    links: isStringList(data.links) ? data.links : [],
  };
}

/** The links the signed-in person shows on their GitHub profile. */
export async function getLinkSuggestions(
  options: SessionRequest = {},
): Promise<string[]> {
  const data = await requestJson<unknown>("/api/profile/links/suggestions", {
    apiUrl: options.apiUrl,
    headers: options.headers,
  });

  if (!isRecord(data) || !isStringList(data.links)) {
    throw new GitkutApiError("Invalid response while loading your GitHub links.");
  }

  return data.links;
}

export async function saveProfile(
  draft: GitkutProfileDraft,
  apiUrl?: string,
): Promise<void> {
  await requestJson<unknown>("/api/profile", { apiUrl, method: "POST", body: draft });
}

/**
 * One page of the scraps on a profile, newest first. What the signed-in person
 * blocked or reported is left out, so the server has to pass their cookie along.
 */
export async function getScraps(
  slug: string,
  options: {
    apiUrl?: string;
    headers?: Record<string, string>;
    page?: number;
    limit?: number;
  } = {},
): Promise<GitkutScrapPage> {
  const data = await requestJson<unknown>(
    `/api/profiles/${encodeURIComponent(slug)}/scraps`,
    {
      apiUrl: options.apiUrl,
      headers: options.headers,
      query: { page: options.page, limit: options.limit },
    },
  );

  if (!isGitkutScrapPage(data)) {
    throw new GitkutApiError("Invalid response while loading scraps.");
  }

  return data;
}

/** Writes a scrap on someone's page as the signed-in user. */
export async function postScrap(
  slug: string,
  message: string,
  apiUrl?: string,
  /** The scrap being answered. */
  replyTo?: string,
): Promise<GitkutScrap> {
  const data = await requestJson<unknown>(
    `/api/profiles/${encodeURIComponent(slug)}/scraps`,
    {
      apiUrl,
      method: "POST",
      body: { message, replyTo },
    },
  );

  if (!isRecord(data) || !isGitkutScrap(data.scrap)) {
    throw new GitkutApiError("Invalid response while posting the scrap.");
  }

  return data.scrap;
}

export async function deleteScrap(id: string, apiUrl?: string): Promise<void> {
  await requestJson<unknown>(`/api/scraps/${encodeURIComponent(id)}`, {
    apiUrl,
    method: "DELETE",
  });
}

/** Sends a scrap to the moderators; the person who does it stops seeing it. */
export async function reportScrap(
  id: string,
  reason: ReportReason,
  apiUrl?: string,
): Promise<void> {
  await requestJson<unknown>(`/api/scraps/${encodeURIComponent(id)}/report`, {
    apiUrl,
    method: "POST",
    body: { reason },
  });
}

/** Shows a scrap on the README card of the page's owner, or takes it off. */
export async function setScrapOnReadme(
  id: string,
  shown: boolean,
  apiUrl?: string,
): Promise<void> {
  await requestJson<unknown>(`/api/scraps/${encodeURIComponent(id)}/readme`, {
    apiUrl,
    method: shown ? "POST" : "DELETE",
  });
}

export async function setBlocked(
  username: string,
  blocked: boolean,
  apiUrl?: string,
): Promise<void> {
  await requestJson<unknown>(`/api/blocks/${encodeURIComponent(username)}`, {
    apiUrl,
    method: blocked ? "POST" : "DELETE",
  });
}

export async function getBlocked(
  options: SessionRequest = {},
): Promise<GitkutBlockedPerson[]> {
  const data = await requestJson<unknown>("/api/blocks", {
    apiUrl: options.apiUrl,
    headers: options.headers,
  });

  if (
    !isRecord(data) ||
    !Array.isArray(data.blocked) ||
    !data.blocked.every(
      (person) =>
        isRecord(person) &&
        typeof person.username === "string" &&
        typeof person.name === "string" &&
        typeof person.avatarUrl === "string",
    )
  ) {
    throw new GitkutApiError("Invalid response while loading the blocked people.");
  }

  return data.blocked as GitkutBlockedPerson[];
}

/** Deletes the signed-in person's account for good. */
export async function deleteAccount(username: string, apiUrl?: string): Promise<void> {
  await requestJson<unknown>("/api/account", {
    apiUrl,
    method: "DELETE",
    body: { confirm: username },
  });
}

/** Opens as a download of everything Gitkut keeps about whoever is signed in. */
export function getAccountExportUrl(apiUrl?: string): string {
  return `${resolveApiUrl(apiUrl)}/api/account/export`;
}

/** The reported scraps and testimonials, for moderators. */
export async function getReports(
  options: SessionRequest = {},
): Promise<GitkutReport[]> {
  const data = await requestJson<unknown>("/api/moderation/reports", {
    apiUrl: options.apiUrl,
    headers: options.headers,
  });
  // An API one release behind sends no news.
  const { reports, testimonials = [], news = [] } = isRecord(data) ? data : {};

  if (!Array.isArray(reports) || !Array.isArray(testimonials) || !Array.isArray(news)) {
    throw new GitkutApiError("Invalid response while loading the reports.");
  }

  return [
    ...reports.map((report) => toReport("scrap", report, "scrapId")),
    ...testimonials.map((report) => toReport("testimonial", report, "testimonialId")),
    ...news.map((report) => toReport("news", report, "newsId")),
  ];
}

function toReport(
  kind: GitkutReport["kind"],
  value: unknown,
  idField: string,
): GitkutReport {
  if (
    !isRecord(value) ||
    typeof value[idField] !== "string" ||
    typeof value.message !== "string" ||
    typeof value.pageSlug !== "string" ||
    !Array.isArray(value.reasons)
  ) {
    throw new GitkutApiError("Invalid response while loading the reports.");
  }

  return { ...(value as Omit<GitkutReport, "kind" | "id">), kind, id: value[idField] };
}

export async function resolveReport(
  report: Pick<GitkutReport, "kind" | "id">,
  action: "remove" | "keep",
  apiUrl?: string,
): Promise<void> {
  const kind = report.kind === "news" ? "news" : `${report.kind}s`;

  await requestJson<unknown>(
    `/api/moderation/${kind}/${encodeURIComponent(report.id)}`,
    { apiUrl, method: "POST", body: { action } },
  );
}

/** The testimonials on someone's page, the last accepted first. */
export async function getTestimonials(
  slug: string,
  options: SessionRequest & { page?: number; limit?: number } = {},
): Promise<GitkutTestimonialPage> {
  const data = await requestJson<unknown>(
    `/api/profiles/${encodeURIComponent(slug)}/testimonials`,
    {
      apiUrl: options.apiUrl,
      headers: options.headers,
      query: { page: options.page, limit: options.limit },
    },
  );

  if (
    !isRecord(data) ||
    !isTestimonialList(data.testimonials) ||
    typeof data.page !== "number" ||
    typeof data.pageSize !== "number" ||
    typeof data.total !== "number"
  ) {
    throw new GitkutApiError("Invalid response while loading testimonials.");
  }

  return data as GitkutTestimonialPage;
}

/** What waits for the signed-in person, what is on their page, what they wrote. */
export async function getOwnTestimonials(
  options: SessionRequest = {},
): Promise<GitkutOwnTestimonials> {
  const data = await requestJson<unknown>("/api/testimonials", {
    apiUrl: options.apiUrl,
    headers: options.headers,
  });

  if (
    !isRecord(data) ||
    !isTestimonialList(data.waiting) ||
    !isTestimonialList(data.shown) ||
    !isTestimonialList(data.written)
  ) {
    throw new GitkutApiError("Invalid response while loading your testimonials.");
  }

  return { waiting: data.waiting, shown: data.shown, written: data.written };
}

/** What the signed-in person had written about someone, and what may help. */
export async function getTestimonialDraft(
  slug: string,
  options: SessionRequest = {},
): Promise<GitkutTestimonialDraft> {
  const data = await requestJson<unknown>(
    `/api/profiles/${encodeURIComponent(slug)}/testimonial`,
    { apiUrl: options.apiUrl, headers: options.headers },
  );

  if (
    !isRecord(data) ||
    !(data.testimonial === null || isTestimonial(data.testimonial))
  ) {
    throw new GitkutApiError("Invalid response while loading your testimonial.");
  }

  const { lastScrap } = data;

  return {
    testimonial: data.testimonial,
    lastScrap:
      isRecord(lastScrap) &&
      typeof lastScrap.message === "string" &&
      typeof lastScrap.authorName === "string"
        ? { message: lastScrap.message, authorName: lastScrap.authorName }
        : null,
  };
}

export async function writeTestimonial(
  slug: string,
  message: string,
  apiUrl?: string,
): Promise<void> {
  await requestJson<unknown>(`/api/profiles/${encodeURIComponent(slug)}/testimonial`, {
    apiUrl,
    method: "POST",
    body: { message },
  });
}

/** Accepts the text that was read: one changed since then is refused. */
export async function acceptTestimonial(
  testimonial: Pick<GitkutTestimonial, "id" | "writtenAt">,
  apiUrl?: string,
): Promise<void> {
  await requestJson<unknown>(
    `/api/testimonials/${encodeURIComponent(testimonial.id)}/accept`,
    { apiUrl, method: "POST", body: { writtenAt: testimonial.writtenAt } },
  );
}

export async function declineTestimonial(id: string, apiUrl?: string): Promise<void> {
  await requestJson<unknown>(`/api/testimonials/${encodeURIComponent(id)}/decline`, {
    apiUrl,
    method: "POST",
  });
}

export async function deleteTestimonial(id: string, apiUrl?: string): Promise<void> {
  await requestJson<unknown>(`/api/testimonials/${encodeURIComponent(id)}`, {
    apiUrl,
    method: "DELETE",
  });
}

export async function reportTestimonial(
  id: string,
  reason: ReportReason,
  apiUrl?: string,
): Promise<void> {
  await requestJson<unknown>(`/api/testimonials/${encodeURIComponent(id)}/report`, {
    apiUrl,
    method: "POST",
    body: { reason },
  });
}

function isTestimonialList(value: unknown): value is GitkutTestimonial[] {
  return Array.isArray(value) && value.every(isTestimonial);
}

function isTestimonial(value: unknown): value is GitkutTestimonial {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.message === "string" &&
    typeof value.writtenAt === "string" &&
    typeof value.accepted === "boolean" &&
    isGitkutFriend(value.person)
  );
}

/** Tells the API the owner has opened their scrapbook, which resets the counter. */
export async function markScrapsSeen(apiUrl?: string): Promise<void> {
  await requestJson<unknown>("/api/scrapbook/seen", {
    apiUrl,
    method: "POST",
  });
}

/** Chooses who may write on the signed-in person's scrapbook. */
export async function setWhoCanWrite(
  whoCanWrite: WhoCanWrite,
  apiUrl?: string,
): Promise<WhoCanWrite> {
  const data = await requestJson<unknown>("/api/scrapbook/settings", {
    apiUrl,
    method: "POST",
    body: { whoCanWrite },
  });

  if (!isRecord(data) || !isWhoCanWrite(data.whoCanWrite)) {
    throw new GitkutApiError("Invalid response while saving the setting.");
  }

  return data.whoCanWrite;
}

/** Shows the README of the signed-in person on their page, or takes it off. */
export async function setShowReadme(show: boolean, apiUrl?: string): Promise<boolean> {
  const data = await requestJson<unknown>("/api/profile/readme", {
    apiUrl,
    method: "POST",
    body: { show },
  });

  if (!isRecord(data) || typeof data.showReadme !== "boolean") {
    throw new GitkutApiError("Invalid response while saving the setting.");
  }

  return data.showReadme;
}

/** Remembers the signed-in person's language, for the image of their page. */
export async function saveLanguage(locale: Locale, apiUrl?: string): Promise<void> {
  await requestJson<unknown>("/api/profile/language", {
    apiUrl,
    method: "POST",
    body: { locale },
  });
}

/** Someone's friends, A to Z. Anyone may read them. */
export async function getFriends(
  slug: string,
  options: { apiUrl?: string; page?: number; limit?: number } = {},
): Promise<GitkutFriendPage> {
  const data = await requestJson<unknown>(
    `/api/profiles/${encodeURIComponent(slug)}/friends`,
    { apiUrl: options.apiUrl, query: { page: options.page, limit: options.limit } },
  );

  if (!isGitkutFriendPage(data)) {
    throw new GitkutApiError("Invalid response while loading friends.");
  }

  return data;
}

/** The signed-in person's own friends, private profiles included. */
export async function getMyFriends(
  options: SessionRequest & { page?: number; limit?: number } = {},
): Promise<GitkutFriendPage> {
  const data = await requestJson<unknown>("/api/friends", {
    apiUrl: options.apiUrl,
    headers: options.headers,
    query: { page: options.page, limit: options.limit },
  });

  if (!isGitkutFriendPage(data)) {
    throw new GitkutApiError("Invalid response while loading friends.");
  }

  return data;
}

export async function getFriendship(
  slug: string,
  options: SessionRequest = {},
): Promise<GitkutFriendship> {
  const data = await requestJson<unknown>(
    `/api/profiles/${encodeURIComponent(slug)}/friendship`,
    { apiUrl: options.apiUrl, headers: options.headers },
  );

  if (
    !isRecord(data) ||
    !isFriendRelation(data.relation) ||
    !isStringOrNull(data.since) ||
    !isRecord(data.inCommon) ||
    typeof data.inCommon.total !== "number" ||
    !Array.isArray(data.inCommon.friends) ||
    !data.inCommon.friends.every(isGitkutFriend)
  ) {
    throw new GitkutApiError("Invalid response while loading the friendship.");
  }

  return {
    ...(data as GitkutFriendship),
    compliments: isCompliments(data.compliments) ? data.compliments : null,
  };
}

/** Says what the signed-in person thinks of a friend; zeros take it back. */
export async function giveCompliments(
  slug: string,
  compliments: GitkutCompliments,
  apiUrl?: string,
): Promise<{ given: GitkutCompliments; received: GitkutCompliments }> {
  const data = await requestJson<unknown>(
    `/api/profiles/${encodeURIComponent(slug)}/compliments`,
    { apiUrl, method: "POST", body: compliments },
  );

  if (!isRecord(data) || !isCompliments(data.given) || !isCompliments(data.received)) {
    throw new GitkutApiError("Invalid response while leaving a compliment.");
  }

  return { given: data.given, received: data.received };
}

function isCompliments(value: unknown): value is GitkutCompliments {
  return (
    isRecord(value) &&
    [value.trusty, value.cool, value.sexy].every(
      (level) => level === 0 || level === 1 || level === 2 || level === 3,
    )
  );
}

/**
 * Asks the owner of a page to be friends, or accepts their request. Resolves
 * to where the two stand afterwards.
 */
export async function requestFriendship(
  slug: string,
  apiUrl?: string,
): Promise<{ relation: FriendRelation; since: string | null }> {
  return readRelation(
    await requestJson<unknown>(`/api/profiles/${encodeURIComponent(slug)}/friendship`, {
      apiUrl,
      method: "POST",
    }),
  );
}

/** Cancels a request, ignores one, or ends a friendship. */
export async function removeFriendship(
  slug: string,
  apiUrl?: string,
): Promise<{ relation: FriendRelation; since: string | null }> {
  return readRelation(
    await requestJson<unknown>(`/api/profiles/${encodeURIComponent(slug)}/friendship`, {
      apiUrl,
      method: "DELETE",
    }),
  );
}

export async function getFriendRequests(
  options: SessionRequest = {},
): Promise<GitkutFriendRequest[]> {
  const data = await requestJson<unknown>("/api/friends/requests", {
    apiUrl: options.apiUrl,
    headers: options.headers,
  });

  if (
    !isRecord(data) ||
    !Array.isArray(data.requests) ||
    !data.requests.every(
      (request) =>
        isGitkutFriend(request) &&
        typeof (request as Record<string, unknown>).createdAt === "string" &&
        typeof (request as Record<string, unknown>).friendsInCommon === "number",
    )
  ) {
    throw new GitkutApiError("Invalid response while loading friend requests.");
  }

  return data.requests as GitkutFriendRequest[];
}

export async function getSentRequests(
  options: SessionRequest = {},
): Promise<GitkutSentRequests> {
  const data = await requestJson<unknown>("/api/friends/requests/sent", {
    apiUrl: options.apiUrl,
    headers: options.headers,
  });

  if (
    !isRecord(data) ||
    typeof data.total !== "number" ||
    !Array.isArray(data.requests) ||
    !data.requests.every(
      (request) =>
        isGitkutFriend(request) &&
        typeof (request as Record<string, unknown>).createdAt === "string",
    )
  ) {
    throw new GitkutApiError("Invalid response while loading the sent requests.");
  }

  return data as GitkutSentRequests;
}

export async function getFriendSuggestions(
  options: SessionRequest = {},
): Promise<GitkutFriendSuggestions> {
  const data = await requestJson<unknown>("/api/friends/suggestions", {
    apiUrl: options.apiUrl,
    headers: options.headers,
  });

  if (
    !isRecord(data) ||
    !Array.isArray(data.suggestions) ||
    !data.suggestions.every(isGitkutFriendSuggestion) ||
    typeof data.total !== "number" ||
    typeof data.followingNotOnGitkut !== "number" ||
    typeof data.unavailable !== "boolean"
  ) {
    throw new GitkutApiError("Invalid response while loading suggestions.");
  }

  return data as GitkutFriendSuggestions;
}

/** The people someone invited who have not arrived yet. */
/** What friends told about their projects, and what the signed-in user told. */
export async function getNews(options: SessionRequest = {}): Promise<GitkutNews> {
  const data = await requestJson<unknown>("/api/news", {
    apiUrl: options.apiUrl,
    headers: options.headers,
  });

  if (
    !isRecord(data) ||
    !Array.isArray(data.news) ||
    !data.news.every(isGitkutNewsItem) ||
    !(data.mine === null || isGitkutNewsItem(data.mine)) ||
    !isStringOrNull(data.nextAt)
  ) {
    throw new GitkutApiError("Invalid response while loading the news.");
  }

  return { news: data.news, mine: data.mine, nextAt: data.nextAt };
}

/** What the owner of a page told, or null when the reader may not see any. */
export async function getProfileNews(
  slug: string,
  options: SessionRequest = {},
): Promise<GitkutNewsItem | null> {
  const data = await requestJson<unknown>(
    `/api/profiles/${encodeURIComponent(slug)}/news`,
    { apiUrl: options.apiUrl, headers: options.headers },
  );

  if (!isRecord(data) || !(data.news === null || isGitkutNewsItem(data.news))) {
    throw new GitkutApiError("Invalid response while loading the news.");
  }

  return data.news;
}

/** Changes the text of what the signed-in user told. */
export async function editNews(
  id: string,
  message: string,
  apiUrl?: string,
): Promise<void> {
  await requestJson<unknown>(`/api/news/${encodeURIComponent(id)}`, {
    apiUrl,
    method: "POST",
    body: { message },
  });
}

export async function tellNews(
  repoId: number,
  message: string,
  apiUrl?: string,
): Promise<void> {
  await requestJson<unknown>("/api/news", {
    apiUrl,
    method: "POST",
    body: { repoId, message },
  });
}

export async function deleteNews(apiUrl?: string): Promise<void> {
  await requestJson<unknown>("/api/news", { apiUrl, method: "DELETE" });
}

/** Sends it to the moderators; the person who does it stops seeing it. */
export async function reportNews(
  id: string,
  reason: ReportReason,
  apiUrl?: string,
): Promise<void> {
  await requestJson<unknown>(`/api/news/${encodeURIComponent(id)}/report`, {
    apiUrl,
    method: "POST",
    body: { reason },
  });
}

export async function getInvites(
  options: SessionRequest = {},
): Promise<GitkutInvite[]> {
  const data = await requestJson<unknown>("/api/invites", {
    apiUrl: options.apiUrl,
    headers: options.headers,
  });

  if (
    !isRecord(data) ||
    !Array.isArray(data.invites) ||
    !data.invites.every(
      (invite) =>
        isRecord(invite) &&
        typeof invite.username === "string" &&
        typeof invite.name === "string" &&
        typeof invite.avatarUrl === "string" &&
        typeof invite.createdAt === "string",
    )
  ) {
    throw new GitkutApiError("Invalid response while loading the invites.");
  }

  return data.invites as GitkutInvite[];
}

/** Invites a GitHub account, or tells where to find it when it is here already. */
export async function invitePerson(
  username: string,
  apiUrl?: string,
): Promise<{ username: string } | { alreadyHere: string }> {
  const data = await requestJson<unknown>("/api/invites", {
    apiUrl,
    method: "POST",
    body: { username },
  });

  if (isRecord(data) && typeof data.slug === "string") {
    return { alreadyHere: data.slug };
  }

  if (isRecord(data) && typeof data.username === "string") {
    return { username: data.username };
  }

  throw new GitkutApiError("Invalid response while inviting.");
}

export async function cancelInvite(username: string, apiUrl?: string): Promise<void> {
  await requestJson<unknown>(`/api/invites/${encodeURIComponent(username)}`, {
    apiUrl,
    method: "DELETE",
  });
}

/** The README someone keeps for their Gitkut page, or null when there is none. */
export async function getReadme(
  slug: string,
  options: SessionRequest = {},
): Promise<GitkutReadme | null> {
  const data = await requestJson<unknown>(
    `/api/profiles/${encodeURIComponent(slug)}/readme`,
    {
      apiUrl: options.apiUrl,
      headers: options.headers,
      query: options.refresh ? { refresh: "1" } : undefined,
    },
  );

  if (isRecord(data) && data.readme === null) {
    return null;
  }

  if (
    !isRecord(data) ||
    !isRecord(data.readme) ||
    !Array.isArray(data.readme.nodes) ||
    !data.readme.nodes.every(isReadmeNode)
  ) {
    throw new GitkutApiError("Invalid response while loading the README.");
  }

  return { nodes: data.readme.nodes, truncated: data.readme.truncated === true };
}

function isReadmeNode(value: unknown): value is ReadmeNode {
  return (
    typeof value === "string" ||
    (isRecord(value) &&
      typeof value.tag === "string" &&
      (value.attrs === undefined ||
        (isRecord(value.attrs) &&
          Object.values(value.attrs).every((attr) => typeof attr === "string"))) &&
      (value.children === undefined ||
        (Array.isArray(value.children) && value.children.every(isReadmeNode))))
  );
}

export async function logout(apiUrl?: string): Promise<void> {
  await requestJson<{ ok: boolean }>("/auth/logout", {
    apiUrl,
    method: "POST",
  });
}

/**
 * Reads what /api/me returned. An API one release behind does not send the
 * scrapbook fields yet, so those fall back to "nothing new".
 */
export function toGitkutMe(value: unknown): GitkutMe | null {
  if (!isGitkutUser(value)) {
    return null;
  }

  const extra = value as GitkutUser & Record<string, unknown>;

  return {
    ...value,
    slug: typeof extra.slug === "string" && extra.slug ? extra.slug : value.username,
    newScraps: typeof extra.newScraps === "number" ? extra.newScraps : 0,
    scrapsSeenAt: typeof extra.scrapsSeenAt === "string" ? extra.scrapsSeenAt : null,
    friendRequests: typeof extra.friendRequests === "number" ? extra.friendRequests : 0,
    newTestimonials:
      typeof extra.newTestimonials === "number" ? extra.newTestimonials : 0,
    whoCanWrite: isWhoCanWrite(extra.whoCanWrite) ? extra.whoCanWrite : "anyone",
    showReadme: extra.showReadme !== false,
    locale: extra.locale === null || isLocale(extra.locale) ? extra.locale : undefined,
    moderator: extra.moderator === true,
  };
}

function readRelation(data: unknown): {
  relation: FriendRelation;
  since: string | null;
} {
  if (!isRecord(data) || !isFriendRelation(data.relation)) {
    throw new GitkutApiError("Invalid response while changing the friendship.");
  }

  return {
    relation: data.relation,
    since: typeof data.since === "string" ? data.since : null,
  };
}

async function requestJson<T>(
  path: string,
  options: {
    allowUnauthorized?: boolean;
    apiUrl?: string;
    body?: unknown;
    headers?: Record<string, string>;
    method?: "GET" | "POST" | "DELETE";
    query?: Record<string, string | number | undefined>;
  } = {},
): Promise<T | null> {
  let response: Response;

  try {
    response = await fetch(buildUrl(path, options.apiUrl, options.query), {
      credentials: "include",
      method: options.method ?? "GET",
      headers: {
        ...options.headers,
        ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new GitkutApiError("Could not connect to the Gitkut API.");
  }

  if (response.status === 401) {
    if (options.allowUnauthorized) {
      return null;
    }

    throw new GitkutUnauthorizedError();
  }

  if (!response.ok) {
    throw new GitkutApiError(
      `Unexpected Gitkut API error (${response.status}).`,
      response.status,
      await readErrorCode(response),
    );
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new GitkutApiError("The API returned invalid JSON.");
  }
}

function buildUrl(
  path: string,
  apiUrl: string | undefined,
  query: Record<string, string | number | undefined> | undefined,
): string {
  const params = new URLSearchParams();

  for (const [name, value] of Object.entries(query ?? {})) {
    if (value !== undefined) {
      params.set(name, String(value));
    }
  }

  const search = params.toString();

  return `${resolveApiUrl(apiUrl)}${path}${search ? `?${search}` : ""}`;
}

async function readErrorCode(response: Response): Promise<string | undefined> {
  try {
    const body: unknown = await response.json();

    return isRecord(body) && typeof body.code === "string" ? body.code : undefined;
  } catch {
    return undefined;
  }
}

function isGitkutPublicProfile(value: unknown): value is GitkutPublicProfile {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isGitkutProfile(value.profile) &&
    isGitkutUser(value.user) &&
    Array.isArray(value.repos) &&
    value.repos.every(isGitkutRepo)
  );
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isGitkutProfile(value: unknown): value is GitkutProfile {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.slug === "string" &&
    (typeof value.displayName === "string" || value.displayName === null) &&
    (typeof value.gitkutBio === "string" || value.gitkutBio === null) &&
    typeof value.mood === "string" &&
    (typeof value.currentlyHackingOn === "string" ||
      value.currentlyHackingOn === null) &&
    (value.links === undefined || isStringList(value.links)) &&
    typeof value.theme === "string" &&
    typeof value.isPublic === "boolean" &&
    (value.whoCanWrite === undefined || isWhoCanWrite(value.whoCanWrite)) &&
    (value.locale === undefined || value.locale === null || isLocale(value.locale)) &&
    typeof value.createdAt === "string" &&
    typeof value.updatedAt === "string"
  );
}

function isGitkutUser(value: unknown): value is GitkutUser {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === "number" &&
    typeof value.username === "string" &&
    (typeof value.name === "string" || value.name === null) &&
    typeof value.avatarUrl === "string" &&
    typeof value.url === "string" &&
    (typeof value.bio === "string" || value.bio === null) &&
    typeof value.followers === "number" &&
    typeof value.following === "number" &&
    typeof value.publicRepos === "number" &&
    (typeof value.githubCreatedAt === "string" ||
      value.githubCreatedAt === null ||
      value.githubCreatedAt === undefined)
  );
}

function isGitkutRepo(value: unknown): value is GitkutRepo {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === "number" &&
    typeof value.name === "string" &&
    typeof value.fullName === "string" &&
    typeof value.url === "string" &&
    (value.siteUrl === undefined || isStringOrNull(value.siteUrl)) &&
    (typeof value.description === "string" || value.description === null) &&
    (typeof value.language === "string" || value.language === null) &&
    typeof value.stars === "number" &&
    typeof value.forks === "number" &&
    typeof value.isFork === "boolean" &&
    typeof value.updatedAt === "string"
  );
}

function isGitkutRepoStats(value: unknown): value is GitkutRepoStats {
  return (
    isRecord(value) &&
    typeof value.stars === "number" &&
    isStringOrNull(value.mainLanguage)
  );
}

function isFeaturedRepo(value: unknown): value is { id: number; name: string } {
  return (
    isRecord(value) && typeof value.id === "number" && typeof value.name === "string"
  );
}

function isGitkutScrapPage(value: unknown): value is GitkutScrapPage {
  if (!isRecord(value)) {
    return false;
  }

  return (
    Array.isArray(value.scraps) &&
    value.scraps.every(isGitkutScrap) &&
    typeof value.page === "number" &&
    typeof value.pageSize === "number" &&
    typeof value.total === "number"
  );
}

function isGitkutScrap(value: unknown): value is GitkutScrap {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === "string" &&
    typeof value.authorName === "string" &&
    (typeof value.authorUsername === "string" || value.authorUsername === null) &&
    (typeof value.authorAvatarUrl === "string" || value.authorAvatarUrl === null) &&
    (typeof value.authorSlug === "string" || value.authorSlug === null) &&
    typeof value.message === "string" &&
    typeof value.createdAt === "string" &&
    // An API one release behind sends neither of these.
    (value.replyTo === undefined ||
      value.replyTo === null ||
      (isRecord(value.replyTo) &&
        typeof value.replyTo.authorName === "string" &&
        typeof value.replyTo.message === "string")) &&
    (value.replies === undefined ||
      (Array.isArray(value.replies) &&
        value.replies.every(
          (reply) =>
            isRecord(reply) &&
            typeof reply.id === "string" &&
            typeof reply.authorName === "string" &&
            typeof reply.message === "string" &&
            typeof reply.createdAt === "string",
        )))
  );
}

function isGitkutFriendPage(value: unknown): value is GitkutFriendPage {
  return (
    isRecord(value) &&
    Array.isArray(value.friends) &&
    value.friends.every(isGitkutFriend) &&
    typeof value.page === "number" &&
    typeof value.pageSize === "number" &&
    typeof value.total === "number"
  );
}

function isGitkutFriend(value: unknown): value is GitkutFriend {
  return (
    isRecord(value) &&
    typeof value.username === "string" &&
    typeof value.name === "string" &&
    typeof value.avatarUrl === "string" &&
    isStringOrNull(value.slug)
  );
}

function isGitkutNewsItem(value: unknown): value is GitkutNewsItem {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    isGitkutFriend(value.person) &&
    typeof value.message === "string" &&
    typeof value.createdAt === "string" &&
    isRecord(value.repo) &&
    typeof value.repo.name === "string" &&
    typeof value.repo.url === "string" &&
    isStringOrNull(value.repo.siteUrl)
  );
}

function isGitkutFriendSuggestion(value: unknown): value is GitkutFriendSuggestion {
  return (
    isGitkutFriend(value) &&
    ["mutual", "following", "follower"].includes(
      (value as Record<string, unknown>).reason as string,
    )
  );
}

function isFriendRelation(value: unknown): value is FriendRelation {
  return (
    value === "self" ||
    value === "none" ||
    value === "sent" ||
    value === "received" ||
    value === "friends" ||
    value === "blocked"
  );
}

function isWhoCanWrite(value: unknown): value is WhoCanWrite {
  return value === "anyone" || value === "friends";
}

function isStringOrNull(value: unknown): value is string | null {
  return typeof value === "string" || value === null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function resolveApiUrl(apiUrl?: string): string {
  return (
    apiUrl ||
    import.meta.env.VITE_API_URL ||
    import.meta.env.NUXT_PUBLIC_API_URL ||
    DEFAULT_API_URL
  );
}
