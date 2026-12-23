import type { FriendRelation, WhoCanWrite } from "../types/gitkut";

export function friendsPath(slug: string, page = 1): string {
  const path = `/${slug}/friends`;

  return page > 1 ? `${path}?page=${page}` : path;
}

/** The signed-in person's own friends page. */
export function myFriendsPath(_slug = "", page = 1): string {
  return page > 1 ? `/friends?page=${page}` : "/friends";
}

/**
 * Whether the visitor may write on a scrapbook: anyone signed in may, unless
 * the owner keeps it for friends or the visitor blocked them.
 */
export function canWriteOnScrapbook(
  whoCanWrite: WhoCanWrite | undefined,
  relation: FriendRelation | null | undefined,
): boolean {
  return (
    relation !== "blocked" &&
    (whoCanWrite !== "friends" || relation === "self" || relation === "friends")
  );
}

export type FriendshipErrorKey =
  | "friendship.error.signedOut"
  | "friendship.error.rateLimited"
  | "friendship.error.notAllowed"
  | "friendship.error.generic";

/** Which message explains a friendship action that failed. */
export function friendshipErrorKey(cause: unknown): FriendshipErrorKey {
  const { status, code } = (
    typeof cause === "object" && cause !== null ? cause : {}
  ) as { status?: unknown; code?: unknown };

  if (status === 401) {
    return "friendship.error.signedOut";
  }

  if (status === 429 || code === "rate_limited") {
    return "friendship.error.rateLimited";
  }

  if (code === "not_allowed" || code === "blocked") {
    return "friendship.error.notAllowed";
  }

  return "friendship.error.generic";
}

/** "Ada", "Ada and Bruno", "Ada, Bruno and 3 more": names for a short sentence. */
export function listNames(
  names: string[],
  total: number,
  words: { and: string; more: (count: number) => string },
): string {
  const shown = names.slice(0, 2);
  const rest = total - shown.length;

  if (shown.length === 0) {
    return "";
  }

  if (rest > 0) {
    return `${shown.join(", ")} ${words.and} ${words.more(rest)}`;
  }

  if (shown.length === 1) {
    return shown[0] ?? "";
  }

  return `${shown[0]} ${words.and} ${shown[1]}`;
}
