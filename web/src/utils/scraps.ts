import type { GitkutScrap } from "../types/gitkut";

/** The same limit the API enforces. */
export const SCRAP_MAX_LENGTH = 500;

type Viewer = { username: string } | null | undefined;

/** Length the way people count it: an emoji is one character, not two. */
export function countCharacters(text: string): number {
  return [...text.trim()].length;
}

export function canPostScrap(text: string): boolean {
  const length = countCharacters(text);

  return length > 0 && length <= SCRAP_MAX_LENGTH;
}

/** The author of a scrap and the owner of the page it is on can remove it. */
export function canDeleteScrap(
  scrap: GitkutScrap,
  viewer: Viewer,
  ownerUsername: string,
): boolean {
  if (!viewer) {
    return false;
  }

  return (
    sameUsername(viewer.username, ownerUsername) ||
    sameUsername(viewer.username, scrap.authorUsername)
  );
}

/**
 * A reply is a scrap on the author's own page, so it needs an author who has
 * a public page and who is not the person replying.
 */
export function canReplyToScrap(scrap: GitkutScrap, viewer: Viewer): boolean {
  return (
    Boolean(viewer) &&
    Boolean(scrap.authorSlug) &&
    !sameUsername(viewer?.username, scrap.authorUsername)
  );
}

/** Anyone signed in can report what someone else wrote. */
export function canReportScrap(scrap: GitkutScrap, viewer: Viewer): boolean {
  return Boolean(viewer) && !sameUsername(viewer?.username, scrap.authorUsername);
}

/** The owner chooses what others wrote on their page for the README card. */
export function canShowOnReadme(
  scrap: GitkutScrap,
  viewer: Viewer,
  ownerUsername: string,
): boolean {
  return (
    sameUsername(viewer?.username, ownerUsername) &&
    Boolean(scrap.authorUsername) &&
    !sameUsername(scrap.authorUsername, ownerUsername)
  );
}

/** New for the owner: written by someone else after they last looked. */
export function isNewScrap(
  scrap: GitkutScrap,
  seenAt: string | null,
  ownerUsername: string,
): boolean {
  if (sameUsername(scrap.authorUsername, ownerUsername)) {
    return false;
  }

  return seenAt === null || scrap.createdAt > seenAt;
}

export function totalPages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
}

/**
 * The page to go to when the address asks for one past the last: the last
 * that exists. Null when the page is fine, or the list could not be loaded.
 */
export function lastPageInstead(
  page: number,
  list: { total: number; pageSize: number } | null | undefined,
): number | null {
  const last = list ? totalPages(list.total, list.pageSize) : page;

  return page > last ? last : null;
}

/** Reads ?page= from the address; anything that is not a page number is 1. */
export function pageFromQuery(value: unknown): number {
  const text = Array.isArray(value) ? value[0] : value;

  return typeof text === "string" && /^[1-9]\d{0,5}$/.test(text) ? Number(text) : 1;
}

export function showingRange(
  page: number,
  pageSize: number,
  total: number,
): { from: number; to: number } {
  const from = (page - 1) * pageSize + 1;

  // Nothing to show: no scraps at all, or a page past the last one.
  if (total === 0 || from > total) {
    return { from: 0, to: 0 };
  }

  return { from, to: Math.min(from + pageSize - 1, total) };
}

export function scrapbookPath(slug: string, page = 1): string {
  const path = `/${slug}/scrapbook`;

  return page > 1 ? `${path}?page=${page}` : path;
}

export type ScrapErrorKey =
  | "scraps.error.signedOut"
  | "scraps.error.rateLimited"
  | "scraps.error.friendsOnly"
  | "scraps.error.notAllowed"
  | "scraps.error.generic";

/** Which message explains a failed attempt to write a scrap. */
export function scrapErrorKey(cause: unknown): ScrapErrorKey {
  const { status, code } = (
    typeof cause === "object" && cause !== null ? cause : {}
  ) as { status?: unknown; code?: unknown };

  if (status === 401) {
    return "scraps.error.signedOut";
  }

  if (status === 429 || code === "rate_limited") {
    return "scraps.error.rateLimited";
  }

  if (code === "friends_only") {
    return "scraps.error.friendsOnly";
  }

  if (code === "not_allowed" || code === "blocked") {
    return "scraps.error.notAllowed";
  }

  return "scraps.error.generic";
}

function sameUsername(
  left: string | null | undefined,
  right: string | null | undefined,
): boolean {
  return (
    Boolean(left) && Boolean(right) && left?.toLowerCase() === right?.toLowerCase()
  );
}
