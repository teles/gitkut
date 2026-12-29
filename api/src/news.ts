import {
  areFriends,
  cardColumns,
  FRIEND_IDS_OF,
  type FriendCard,
} from "./friendships.js";
import type { GitHubRepo } from "./github.js";
import { normalizeLink } from "./links.js";
import {
  isReportReason,
  REPORTS_LIMIT,
  REPORTS_PER_DAY,
  type ReportReason,
} from "./reports.js";
import { normalizeMessage } from "./scraps.js";

export const NEWS_MAX_LENGTH = 200;
/** How many of their friends' news someone sees. */
export const NEWS_SHOWN = 5;
/** How long someone waits before telling their friends something else. */
const DAY = 24 * 60 * 60 * 1000;
const NEWS_EVERY_MS = 7 * DAY;

export type NewsRecord = {
  id: string;
  person: FriendCard;
  message: string;
  createdAt: string;
  repo: { name: string; url: string; siteUrl: string | null };
};

/** Reported news, with every open report about it in one place. */
export type ReportedNews = {
  newsId: string;
  message: string;
  reasons: ReportReason[];
  reports: number;
  firstReportedAt: string;
  authorUsername: string;
  pageSlug: string;
  /** Its author deleted it, or told something else since. */
  deleted: boolean;
};

type NewsRow = {
  id: string;
  username: string;
  name: string;
  avatar_url: string;
  slug: string | null;
  message: string;
  created_at: string;
  repo_name: string;
  repo_url: string;
  site_url: string | null;
};

const NEWS_COLUMNS = `
  ${cardColumns("users", "profiles")},
  news.id, news.message, news.created_at, news.repo_name, news.repo_url, news.site_url
`;

export function normalizeNewsMessage(value: unknown): string | null {
  return normalizeMessage(value, NEWS_MAX_LENGTH);
}

/**
 * What the user's friends told, newest first, and what the user told. Being
 * friends is checked on every read, so ending a friendship hides the news too.
 * What the user reported is left out.
 */
export async function listNews(
  db: D1Database,
  userId: string,
  now: Date = new Date(),
): Promise<{ news: NewsRecord[]; mine: NewsRecord | null; nextAt: string | null }> {
  const [friends, own] = await db.batch<NewsRow>([
    db
      .prepare(
        `
        SELECT ${NEWS_COLUMNS}
        FROM (${FRIEND_IDS_OF("?1")}) AS friends
        INNER JOIN news ON news.user_id = friends.id
        INNER JOIN users ON users.id = friends.id
        INNER JOIN profiles ON profiles.user_id = users.id
        WHERE NOT EXISTS (
          SELECT 1 FROM news_reports
          WHERE news_reports.news_id = news.id
            AND news_reports.reporter_user_id = ?1
        )
        ORDER BY news.created_at DESC, users.username
        LIMIT ?2
      `,
      )
      .bind(userId, NEWS_SHOWN),
    db
      .prepare(
        `
        SELECT ${NEWS_COLUMNS}
        FROM news
        INNER JOIN users ON users.id = news.user_id
        INNER JOIN profiles ON profiles.user_id = users.id
        WHERE news.user_id = ?1
      `,
      )
      .bind(userId),
  ]);
  const mine = own?.results[0] ? mapNews(own.results[0]) : null;
  const nextAt = mine ? Date.parse(mine.createdAt) + NEWS_EVERY_MS : 0;

  return {
    news: (friends?.results ?? []).map(mapNews),
    mine,
    nextAt: nextAt > now.getTime() ? new Date(nextAt).toISOString() : null,
  };
}

/**
 * Tells the user's friends about a repository, in place of what they told
 * before. Returns false when the last one is less than a week old. Deleting it
 * makes room for another: friends still see only one from each person.
 */
export async function tellNews(
  db: D1Database,
  userId: string,
  repo: GitHubRepo,
  message: string,
  now: Date = new Date(),
): Promise<boolean> {
  const { meta } = await db
    .prepare(
      `
      INSERT INTO news (id, user_id, repo_id, repo_name, repo_url, site_url, message, created_at)
      VALUES (?9, ?1, ?2, ?3, ?4, ?5, ?6, ?7)
      ON CONFLICT (user_id) DO UPDATE SET
        id = excluded.id,
        repo_id = excluded.repo_id,
        repo_name = excluded.repo_name,
        repo_url = excluded.repo_url,
        site_url = excluded.site_url,
        message = excluded.message,
        created_at = excluded.created_at
      WHERE news.created_at <= ?8
    `,
    )
    .bind(
      userId,
      repo.id,
      repo.name,
      repo.html_url,
      normalizeLink(repo.homepage),
      message,
      now.toISOString(),
      new Date(now.getTime() - NEWS_EVERY_MS).toISOString(),
      crypto.randomUUID(),
    )
    .run();

  return meta.changes > 0;
}

/**
 * What one person told, for someone who opened their page. Null for anyone who
 * is not a friend, exactly as when there is nothing to show.
 */
export async function findNewsOf(
  db: D1Database,
  ownerId: string,
  viewerId: string,
): Promise<NewsRecord | null> {
  if (viewerId !== ownerId && !(await areFriends(db, viewerId, ownerId))) {
    return null;
  }

  const row = await db
    .prepare(
      `
      SELECT ${NEWS_COLUMNS}
      FROM news
      INNER JOIN users ON users.id = news.user_id
      INNER JOIN profiles ON profiles.user_id = users.id
      WHERE news.user_id = ?1
        AND NOT EXISTS (
          SELECT 1 FROM news_reports
          WHERE news_reports.news_id = news.id
            AND news_reports.reporter_user_id = ?2
        )
    `,
    )
    .bind(ownerId, viewerId)
    .first<NewsRow>();

  return row ? mapNews(row) : null;
}

/**
 * Changes the text and nothing else: it keeps its date, so it does not go back
 * to the top, and its id, so whoever reported it still does not see it.
 */
export async function editNews(
  db: D1Database,
  input: { id: string; userId: string; message: string },
): Promise<boolean> {
  const { meta } = await db
    .prepare("UPDATE news SET message = ?3 WHERE id = ?1 AND user_id = ?2")
    .bind(input.id, input.userId, input.message)
    .run();

  return meta.changes > 0;
}

export async function deleteNews(db: D1Database, userId: string): Promise<void> {
  await db.prepare("DELETE FROM news WHERE user_id = ?1").bind(userId).run();
}

/**
 * Sends news to the moderators and stops showing it to whoever reported it.
 * Only a friend can, since nobody else gets to read it.
 */
export async function reportNews(
  db: D1Database,
  input: { id: string; reporterId: string; reason: ReportReason },
  now: Date = new Date(),
): Promise<"reported" | "not_found" | "own" | "rate_limited"> {
  const row = await db
    .prepare(
      "SELECT user_id, message, repo_name, repo_url, site_url FROM news WHERE id = ?1",
    )
    .bind(input.id)
    .first<{
      user_id: string;
      message: string;
      repo_name: string;
      repo_url: string;
      site_url: string | null;
    }>();

  if (row?.user_id === input.reporterId) {
    return "own";
  }

  if (!row || !(await areFriends(db, input.reporterId, row.user_id))) {
    return "not_found";
  }

  const recent = await db
    .prepare(
      "SELECT COUNT(*) AS total FROM news_reports WHERE reporter_user_id = ?1 AND created_at > ?2",
    )
    .bind(input.reporterId, new Date(now.getTime() - DAY).toISOString())
    .first<{ total: number }>();

  if ((recent?.total ?? 0) >= REPORTS_PER_DAY) {
    return "rate_limited";
  }

  // The problem can be where it leads, so the moderator sees that too.
  const links = [row.repo_url, row.site_url].filter(Boolean).join("\n");

  await db
    .prepare(
      `
      INSERT INTO news_reports (
        id, news_id, author_user_id, reporter_user_id, reason, message, created_at
      )
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
      ON CONFLICT (news_id, reporter_user_id) DO NOTHING
    `,
    )
    .bind(
      crypto.randomUUID(),
      input.id,
      row.user_id,
      input.reporterId,
      input.reason,
      `${row.message}\n\n${row.repo_name}\n${links}`,
      now.toISOString(),
    )
    .run();

  return "reported";
}

/**
 * The news with open reports, the oldest report first. Each text that was
 * reported shows apart, since its author can edit it between two reports.
 */
export async function listReportedNews(db: D1Database): Promise<ReportedNews[]> {
  const { results } = await db
    .prepare(
      `
      SELECT
        reports.news_id,
        reports.message,
        GROUP_CONCAT(DISTINCT reports.reason) AS reasons,
        COUNT(*) AS reports,
        MIN(reports.created_at) AS first_reported_at,
        authors.username AS author_username,
        pages.slug AS page_slug,
        MAX(news.id IS NULL) AS deleted
      FROM news_reports AS reports
      INNER JOIN users AS authors ON authors.id = reports.author_user_id
      INNER JOIN profiles AS pages ON pages.user_id = reports.author_user_id
      LEFT JOIN news ON news.id = reports.news_id
      WHERE reports.resolved_at IS NULL
      GROUP BY reports.news_id, reports.message
      ORDER BY first_reported_at
      LIMIT ?1
    `,
    )
    .bind(REPORTS_LIMIT)
    .all<{
      news_id: string;
      message: string;
      reasons: string;
      reports: number;
      first_reported_at: string;
      author_username: string;
      page_slug: string;
      deleted: number;
    }>();

  return results.map((row) => ({
    newsId: row.news_id,
    message: row.message,
    reasons: row.reasons.split(",").filter(isReportReason),
    reports: row.reports,
    firstReportedAt: row.first_reported_at,
    authorUsername: row.author_username,
    pageSlug: row.page_slug,
    deleted: row.deleted === 1,
  }));
}

/**
 * Closes every open report about news, removing it or keeping it. A closed
 * report no longer needs the text it kept, which is erased.
 */
export async function resolveNewsReports(
  db: D1Database,
  id: string,
  action: "remove" | "keep",
  now: Date = new Date(),
): Promise<boolean> {
  const open = await db
    .prepare("SELECT 1 FROM news_reports WHERE news_id = ?1 AND resolved_at IS NULL")
    .bind(id)
    .first();

  // A moderator acts on reports only, never on any news they please.
  if (!open) {
    return false;
  }

  await db.batch([
    db
      .prepare(
        "UPDATE news_reports SET resolved_at = ?2, message = '' WHERE news_id = ?1 AND resolved_at IS NULL",
      )
      .bind(id, now.toISOString()),
    ...(action === "remove"
      ? [db.prepare("DELETE FROM news WHERE id = ?1").bind(id)]
      : []),
  ]);

  return true;
}

function mapNews(row: NewsRow): NewsRecord {
  return {
    id: row.id,
    person: {
      username: row.username,
      name: row.name,
      avatarUrl: row.avatar_url,
      slug: row.slug,
    },
    message: row.message,
    createdAt: row.created_at,
    repo: { name: row.repo_name, url: row.repo_url, siteUrl: row.site_url },
  };
}
