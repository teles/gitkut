export const SCRAP_MAX_LENGTH = 500;
export const SCRAPS_PAGE_SIZE = 10;
export const SCRAPS_MAX_PAGE_SIZE = 20;

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

/** How many scraps one person may write, on all scrapbooks together. */
export const SCRAP_LIMITS = {
  perMinute: 5,
  perDay: 100,
};

export type ScrapRecord = {
  id: string;
  message: string;
  createdAt: string;
  authorUsername: string | null;
  authorName: string;
  authorAvatarUrl: string | null;
  /** The author's public page, when they have one. */
  authorSlug: string | null;
  /** The owner of the page shows it on the card in their GitHub README. */
  onReadme: boolean;
  /** What this scrap answers, while that one still exists. */
  replyTo: { authorName: string; message: string } | null;
  /** What the owner of the page answered, on the page of the author. */
  replies: ScrapReply[];
};

export type ScrapReply = {
  id: string;
  message: string;
  createdAt: string;
  authorName: string;
};

export type ScrapAuthor = {
  userId: string;
  username: string;
  name: string;
  avatarUrl: string;
};

type ScrapRow = {
  id: string;
  message: string;
  created_at: string;
  author_username: string | null;
  author_name: string;
  author_avatar_url: string | null;
  author_slug: string | null;
  readme_at: string | null;
  original_message: string | null;
  original_author_name: string | null;
};

type ReplyRow = {
  id: string;
  message: string;
  created_at: string;
  author_name: string;
  reply_to_scrap_id: string;
};

// The author's current name and avatar come from their account. The copy
// stored with the scrap is what remains if the account is deleted.
const SCRAP_COLUMNS = `
  scraps.id,
  scraps.message,
  scraps.created_at,
  scraps.readme_at,
  COALESCE(authors.username, scraps.author_username) AS author_username,
  COALESCE(author_profiles.display_name, authors.name, scraps.author_name) AS author_name,
  COALESCE(authors.avatar_url, scraps.author_avatar_url) AS author_avatar_url,
  CASE WHEN author_profiles.is_public = 1 THEN author_profiles.slug END AS author_slug,
  originals.message AS original_message,
  COALESCE(original_profiles.display_name, original_authors.name, originals.author_name)
    AS original_author_name
`;

const SCRAP_JOINS = `
  LEFT JOIN users AS authors ON authors.id = scraps.author_user_id
  LEFT JOIN profiles AS author_profiles ON author_profiles.user_id = scraps.author_user_id
  LEFT JOIN scraps AS originals
    ON originals.id = scraps.reply_to_scrap_id AND originals.deleted_at IS NULL
  LEFT JOIN users AS original_authors ON original_authors.id = originals.author_user_id
  LEFT JOIN profiles AS original_profiles
    ON original_profiles.user_id = originals.author_user_id
`;

// Control characters other than the line break, plus the invisible characters
// that reorder or hide text and are used to disguise what a message says. The
// joiners that emoji and some scripts need (U+200C, U+200D) are left alone.
export const UNSAFE_CHARACTERS =
  /[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u200B\u202A-\u202E\u2060-\u2069\uFEFF]/g;

/**
 * Cleans the text someone typed into a scrap. Returns null when what is left
 * is empty or longer than a scrap may be.
 */
export function normalizeScrapMessage(value: unknown): string | null {
  return normalizeMessage(value, SCRAP_MAX_LENGTH);
}

/** The same cleaning, for any text of several lines. */
export function normalizeMessage(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const message = value
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .replace(UNSAFE_CHARACTERS, "")
    .replace(/[ ]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  // Count characters as people see them, so an emoji is not worth two.
  const length = [...message].length;

  return length > 0 && length <= maxLength ? message : null;
}

// Which scraps of a page (?1) a viewer (?2, null when signed out) gets to see.
// Left out: the ones by people the owner or the viewer blocked, and the ones
// the viewer reported. Someone who was blocked still sees their own, so nothing
// tells them about it.
const VISIBLE_SCRAPS = `
  scraps.profile_user_id = ?1
  AND scraps.deleted_at IS NULL
  AND (
    scraps.author_user_id IS ?2
    OR NOT EXISTS (
      SELECT 1 FROM blocks
      WHERE blocks.blocked_user_id = scraps.author_user_id
        AND blocks.blocker_user_id IN (?1, ?2)
    )
  )
  AND NOT EXISTS (
    SELECT 1 FROM scrap_reports
    WHERE scrap_reports.scrap_id = scraps.id
      AND scrap_reports.reporter_user_id = ?2
  )
`;

/** The scraps left on one person's page, newest first. */
export async function listScraps(
  db: D1Database,
  profileUserId: string,
  options: { page: number; pageSize: number; viewerId?: string | null },
): Promise<{ scraps: ScrapRecord[]; total: number }> {
  const offset = (options.page - 1) * options.pageSize;
  const viewerId = options.viewerId ?? null;

  const [rows, count, replies] = await db.batch([
    db
      .prepare(
        `
        SELECT ${SCRAP_COLUMNS}
        FROM scraps
        ${SCRAP_JOINS}
        WHERE ${VISIBLE_SCRAPS}
        ORDER BY scraps.created_at DESC, scraps.id DESC
        LIMIT ?3 OFFSET ?4
      `,
      )
      .bind(profileUserId, viewerId, options.pageSize, offset),
    db
      .prepare(`SELECT COUNT(*) AS total FROM scraps WHERE ${VISIBLE_SCRAPS}`)
      .bind(profileUserId, viewerId),
    // Only what the owner of the page answered shows on it. Someone else's
    // answer would put words here that the owner cannot take down.
    db
      .prepare(
        `
        SELECT
          replies.id,
          replies.message,
          replies.created_at,
          replies.reply_to_scrap_id,
          COALESCE(profiles.display_name, users.name, replies.author_name) AS author_name
        FROM scraps AS replies
        LEFT JOIN users ON users.id = replies.author_user_id
        LEFT JOIN profiles ON profiles.user_id = replies.author_user_id
        WHERE replies.author_user_id = ?1
          AND replies.deleted_at IS NULL
          AND replies.reply_to_scrap_id IN (
            SELECT scraps.id
            FROM scraps
            WHERE ${VISIBLE_SCRAPS}
            ORDER BY scraps.created_at DESC, scraps.id DESC
            LIMIT ?3 OFFSET ?4
          )
          AND NOT EXISTS (
            SELECT 1 FROM scrap_reports
            WHERE scrap_reports.scrap_id = replies.id
              AND scrap_reports.reporter_user_id = ?2
          )
        ORDER BY replies.created_at, replies.id
      `,
      )
      .bind(profileUserId, viewerId, options.pageSize, offset),
  ]);
  const replyRows = (replies?.results ?? []) as ReplyRow[];

  return {
    scraps: ((rows?.results ?? []) as ScrapRow[]).map((row) =>
      mapScrapRow(
        row,
        replyRows.filter((reply) => reply.reply_to_scrap_id === row.id),
      ),
    ),
    total: (count?.results?.[0] as { total: number } | undefined)?.total ?? 0,
  };
}

/**
 * How long the author has to wait before writing again, in seconds, or 0 when
 * they are within the limits. Deleted scraps count: removing one must not buy
 * another.
 */
export async function scrapCooldownSeconds(
  db: D1Database,
  authorUserId: string,
  now: Date = new Date(),
): Promise<number> {
  const minuteAgo = new Date(now.getTime() - MINUTE).toISOString();
  const dayAgo = new Date(now.getTime() - DAY).toISOString();

  const row = await db
    .prepare(
      `
      SELECT
        COUNT(*) AS last_day,
        COALESCE(SUM(created_at > ?2), 0) AS last_minute,
        MIN(created_at) AS oldest_day
      FROM scraps
      WHERE author_user_id = ?1
        AND created_at > ?3
    `,
    )
    .bind(authorUserId, minuteAgo, dayAgo)
    .first<{ last_day: number; last_minute: number; oldest_day: string | null }>();

  if ((row?.last_day ?? 0) >= SCRAP_LIMITS.perDay && row?.oldest_day) {
    // Wait until the oldest of the day's scraps leaves the window and frees a
    // slot: telling the author to come back in an hour would only earn another
    // 429.
    const freesAt = Date.parse(row.oldest_day) + DAY;

    return Math.max(1, Math.ceil((freesAt - now.getTime()) / 1000));
  }

  return (row?.last_minute ?? 0) >= SCRAP_LIMITS.perMinute ? 60 : 0;
}

/**
 * Writes a scrap, as long as the author is within their limits. The counts are
 * checked inside the insert itself, so two scraps racing cannot both slip under
 * a count read a moment before. Returns null when the write was over the limit,
 * which the caller turns into a 429.
 */
export async function createScrap(
  db: D1Database,
  input: {
    profileUserId: string;
    author: ScrapAuthor;
    message: string;
    /**
     * The scrap it answers. It has to be one the owner of this page wrote; any
     * other is left out, and so is one deleted in the meantime.
     */
    replyTo?: string | null;
  },
  now: Date = new Date(),
): Promise<ScrapRecord | null> {
  const id = crypto.randomUUID();
  const minuteAgo = new Date(now.getTime() - MINUTE).toISOString();
  const dayAgo = new Date(now.getTime() - DAY).toISOString();

  const result = await db
    .prepare(
      `
      INSERT INTO scraps (
        id,
        profile_user_id,
        author_user_id,
        author_name,
        author_username,
        author_avatar_url,
        message,
        created_at,
        reply_to_scrap_id
      )
      SELECT
        ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8,
        (
          SELECT id FROM scraps
          WHERE id = ?9 AND author_user_id = ?2 AND deleted_at IS NULL
        )
      WHERE (
          SELECT COUNT(*) FROM scraps
          WHERE author_user_id = ?3 AND created_at > ?10
        ) < ?12
        AND (
          SELECT COUNT(*) FROM scraps
          WHERE author_user_id = ?3 AND created_at > ?11
        ) < ?13
    `,
    )
    .bind(
      id,
      input.profileUserId,
      input.author.userId,
      input.author.name,
      input.author.username,
      input.author.avatarUrl,
      input.message,
      now.toISOString(),
      input.replyTo ?? null,
      dayAgo,
      minuteAgo,
      SCRAP_LIMITS.perDay,
      SCRAP_LIMITS.perMinute,
    )
    .run();

  if ((result.meta.changes ?? 0) === 0) {
    return null;
  }

  const row = await db
    .prepare(`SELECT ${SCRAP_COLUMNS} FROM scraps ${SCRAP_JOINS} WHERE scraps.id = ?1`)
    .bind(id)
    .first<ScrapRow>();

  if (!row) {
    throw new Error("The scrap that was just written could not be read back.");
  }

  return mapScrapRow(row);
}

/**
 * Removes a scrap on behalf of the person who wrote it or of the owner of the
 * page it sits on. Returns false when there is no such scrap for them: one
 * that does not exist and one they may not touch look the same from outside.
 * The text is erased; the empty row stays for the writing limits.
 */
export async function deleteScrap(
  db: D1Database,
  input: { scrapId: string; actorUserId: string },
  now: Date = new Date(),
): Promise<boolean> {
  const result = await db
    .prepare(
      `
      UPDATE scraps
      SET deleted_at = ?3, message = ''
      WHERE id = ?1
        AND deleted_at IS NULL
        AND (profile_user_id = ?2 OR author_user_id = ?2)
    `,
    )
    .bind(input.scrapId, input.actorUserId, now.toISOString())
    .run();

  return (result.meta.changes ?? 0) > 0;
}

/** Scraps other people left on the user's page since they last opened it. */
export async function countNewScraps(
  db: D1Database,
  userId: string,
  seenAt: string | null,
): Promise<number> {
  const row = await db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM scraps
      WHERE ${VISIBLE_SCRAPS}
        AND (author_user_id IS NULL OR author_user_id != ?1)
        AND (?3 IS NULL OR created_at > ?3)
    `,
    )
    .bind(userId, userId, seenAt)
    .first<{ total: number }>();

  return row?.total ?? 0;
}

export async function markScrapsSeen(
  db: D1Database,
  userId: string,
  now: Date = new Date(),
): Promise<string> {
  const seenAt = now.toISOString();

  await db
    .prepare("UPDATE profiles SET scraps_seen_at = ?2 WHERE user_id = ?1")
    .bind(userId, seenAt)
    .run();

  return seenAt;
}

function mapScrapRow(row: ScrapRow, replies: ReplyRow[] = []): ScrapRecord {
  return {
    id: row.id,
    message: row.message,
    createdAt: row.created_at,
    authorUsername: row.author_username,
    authorName: row.author_name,
    authorAvatarUrl: row.author_avatar_url,
    authorSlug: row.author_slug,
    onReadme: row.readme_at !== null,
    replyTo:
      row.original_message !== null && row.original_author_name !== null
        ? { authorName: row.original_author_name, message: row.original_message }
        : null,
    replies: replies.map((reply) => ({
      id: reply.id,
      message: reply.message,
      createdAt: reply.created_at,
      authorName: reply.author_name,
    })),
  };
}
