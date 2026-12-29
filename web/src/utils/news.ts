import type { GitkutNews, GitkutNewsItem } from "../types/gitkut";

/** The same limit the API enforces. */
export const NEWS_MAX_LENGTH = 200;

/** What friends told and what the reader told, in one list by date. */
export function newestFirst(news: GitkutNews): (GitkutNewsItem & { mine: boolean })[] {
  return [
    ...news.news.map((item) => ({ ...item, mine: false })),
    ...(news.mine ? [{ ...news.mine, mine: true }] : []),
  ].sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

export type NewsErrorKey =
  | "news.error.signedOut"
  | "news.error.tooSoon"
  | "news.error.github"
  | "news.error.generic";

/** Which message explains why the news could not be told. */
export function newsErrorKey(cause: unknown): NewsErrorKey {
  const { status, code } = (
    typeof cause === "object" && cause !== null ? cause : {}
  ) as { status?: unknown; code?: unknown };

  if (status === 401) {
    return "news.error.signedOut";
  }

  if (code === "too_soon") {
    return "news.error.tooSoon";
  }

  return code === "github_unavailable" ? "news.error.github" : "news.error.generic";
}
