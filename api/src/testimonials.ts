import {
  isReportReason,
  REPORTS_LIMIT,
  REPORTS_PER_DAY,
  type ReportReason,
} from "./reports.js";
import { normalizeMessage } from "./scraps.js";

export const TESTIMONIAL_MAX_LENGTH = 1000;
export const TESTIMONIALS_PAGE_SIZE = 10;
export const TESTIMONIALS_MAX_PAGE_SIZE = 20;

const DAY = 24 * 60 * 60 * 1000;

type Person = {
  username: string;
  name: string;
  avatarUrl: string;
  /** Their public page, or null when their profile is private. */
  slug: string | null;
};

export type TestimonialRecord = {
  id: string;
  message: string;
  writtenAt: string;
  /** Who wrote it or, in the list of what someone wrote, who it is about. */
  person: Person;
  /** On the page. A declined one says false, and nothing else, to its author. */
  accepted: boolean;
};

export type ReportedTestimonial = {
  testimonialId: string;
  message: string;
  reasons: ReportReason[];
  reports: number;
  firstReportedAt: string;
  authorUsername: string;
  pageSlug: string;
  /** Nobody can read this text on Gitkut any more. */
  deleted: boolean;
};

type TestimonialRow = {
  id: string;
  message: string;
  written_at: string;
  status: string;
  username: string;
  name: string;
  avatar_url: string;
  slug: string | null;
};

// For a query that joins "people" and "people_profiles" to the other person.
const COLUMNS = `
  testimonials.id,
  testimonials.message,
  testimonials.written_at,
  testimonials.status,
  people.username,
  COALESCE(people_profiles.display_name, people.name, people.username) AS name,
  people.avatar_url,
  CASE WHEN people_profiles.is_public = 1 THEN people_profiles.slug END AS slug
`;

const AUTHORS = `
  INNER JOIN users AS people ON people.id = testimonials.from_user_id
  INNER JOIN profiles AS people_profiles ON people_profiles.user_id = people.id
`;

const SUBJECTS = `
  INNER JOIN users AS people ON people.id = testimonials.to_user_id
  INNER JOIN profiles AS people_profiles ON people_profiles.user_id = people.id
`;

// What a page (?1) shows to a viewer (?2, null when signed out): the accepted
// ones, without those of people the viewer blocked or that they reported.
const VISIBLE = `
  testimonials.to_user_id = ?1
  AND testimonials.status = 'accepted'
  AND NOT EXISTS (
    SELECT 1 FROM blocks
    WHERE blocks.blocked_user_id = testimonials.from_user_id
      AND blocks.blocker_user_id = ?2
  )
  AND NOT EXISTS (
    SELECT 1 FROM testimonial_reports
    WHERE testimonial_reports.testimonial_id = testimonials.id
      AND testimonial_reports.message = testimonials.message
      AND testimonial_reports.reporter_user_id = ?2
  )
`;

export function normalizeTestimonial(value: unknown): string | null {
  return normalizeMessage(value, TESTIMONIAL_MAX_LENGTH);
}

/** The testimonials on someone's page, the last accepted first. */
export async function listTestimonials(
  db: D1Database,
  userId: string,
  options: { page: number; pageSize: number; viewerId?: string | null },
): Promise<{ testimonials: TestimonialRecord[]; total: number }> {
  const viewerId = options.viewerId ?? null;
  const [rows, count] = await db.batch([
    db
      .prepare(
        `
        SELECT ${COLUMNS} FROM testimonials ${AUTHORS}
        WHERE ${VISIBLE}
        ORDER BY testimonials.accepted_at DESC, testimonials.id
        LIMIT ?3 OFFSET ?4
      `,
      )
      .bind(userId, viewerId, options.pageSize, (options.page - 1) * options.pageSize),
    db
      .prepare(`SELECT COUNT(*) AS total FROM testimonials WHERE ${VISIBLE}`)
      .bind(userId, viewerId),
  ]);

  return {
    testimonials: ((rows?.results ?? []) as TestimonialRow[]).map(mapRow),
    total: (count?.results?.[0] as { total: number } | undefined)?.total ?? 0,
  };
}

/** What waits for someone's answer, what is on their page and what they wrote. */
export async function listOwnTestimonials(
  db: D1Database,
  userId: string,
): Promise<{
  waiting: TestimonialRecord[];
  shown: TestimonialRecord[];
  written: TestimonialRecord[];
}> {
  // There is at most one from each friend, so no list here grows out of hand.
  const list = async (sql: string) =>
    (await db.prepare(sql).bind(userId).all<TestimonialRow>()).results.map(mapRow);
  const [waiting, shown, written] = await Promise.all([
    list(`SELECT ${COLUMNS} FROM testimonials ${AUTHORS}
      WHERE testimonials.to_user_id = ?1 AND testimonials.status = 'waiting'
      ORDER BY testimonials.written_at DESC, testimonials.id`),
    list(`SELECT ${COLUMNS} FROM testimonials ${AUTHORS}
      WHERE testimonials.to_user_id = ?1 AND testimonials.status = 'accepted'
      ORDER BY testimonials.accepted_at DESC, testimonials.id`),
    list(`SELECT ${COLUMNS} FROM testimonials ${SUBJECTS}
      WHERE testimonials.from_user_id = ?1
      ORDER BY testimonials.written_at DESC, testimonials.id`),
  ]);

  return { waiting, shown, written };
}

export async function countWaitingTestimonials(
  db: D1Database,
  userId: string,
): Promise<number> {
  const row = await db
    .prepare(
      "SELECT COUNT(*) AS total FROM testimonials WHERE to_user_id = ?1 AND status = 'waiting'",
    )
    .bind(userId)
    .first<{ total: number }>();

  return row?.total ?? 0;
}

/** What one person wrote about another, whatever became of it. */
export async function findWrittenTestimonial(
  db: D1Database,
  fromId: string,
  toId: string,
): Promise<TestimonialRecord | null> {
  const row = await db
    .prepare(
      `SELECT ${COLUMNS} FROM testimonials ${SUBJECTS}
      WHERE testimonials.to_user_id = ?1 AND testimonials.from_user_id = ?2`,
    )
    .bind(toId, fromId)
    .first<TestimonialRow>();

  return row ? mapRow(row) : null;
}

/**
 * Keeps what one friend wrote about another, in place of what they had written
 * before. A changed text always waits for a new yes, even when the old one was
 * on the page. The friendship is checked in the same statement, so one that has
 * just ended refuses it. Says whether it was kept.
 */
export async function writeTestimonial(
  db: D1Database,
  fromId: string,
  toId: string,
  message: string,
  now: Date = new Date(),
): Promise<boolean> {
  const result = await db
    .prepare(
      `
      INSERT INTO testimonials
        (id, user_low, user_high, from_user_id, to_user_id, message, status, written_at)
      SELECT ?1, user_low, user_high, ?2, ?3, ?4, 'waiting', ?5
      FROM friendships
      WHERE user_low = MIN(?2, ?3)
        AND user_high = MAX(?2, ?3)
        AND status = 'accepted'
      ON CONFLICT (to_user_id, from_user_id) DO UPDATE SET
        message = excluded.message,
        status = 'waiting',
        written_at = excluded.written_at,
        accepted_at = NULL
    `,
    )
    .bind(crypto.randomUUID(), fromId, toId, message, now.toISOString())
    .run();

  return (result.meta.changes ?? 0) > 0;
}

/**
 * Accepts the text the owner read. "changed" means the author has written
 * another one since: nobody puts words on a page that its owner has not seen.
 */
export async function acceptTestimonial(
  db: D1Database,
  input: { id: string; ownerId: string; writtenAt: string },
  now: Date = new Date(),
): Promise<"accepted" | "changed" | "not_found"> {
  const result = await db
    .prepare(
      `
      UPDATE testimonials
      SET status = 'accepted', accepted_at = ?4
      WHERE id = ?1 AND to_user_id = ?2 AND written_at = ?3 AND status = 'waiting'
    `,
    )
    .bind(input.id, input.ownerId, input.writtenAt, now.toISOString())
    .run();

  if ((result.meta.changes ?? 0) > 0) {
    return "accepted";
  }

  const waiting = await db
    .prepare(
      "SELECT 1 FROM testimonials WHERE id = ?1 AND to_user_id = ?2 AND status = 'waiting'",
    )
    .bind(input.id, input.ownerId)
    .first();

  return waiting ? "changed" : "not_found";
}

/** Refuses one that waits, or takes one off the page. The author is not told. */
export async function declineTestimonial(
  db: D1Database,
  id: string,
  ownerId: string,
): Promise<boolean> {
  const result = await declineStatement(db, id, ownerId).run();

  return (result.meta.changes ?? 0) > 0;
}

/** The author takes back what they wrote. */
export async function deleteTestimonial(
  db: D1Database,
  id: string,
  authorId: string,
): Promise<boolean> {
  const result = await db
    .prepare("DELETE FROM testimonials WHERE id = ?1 AND from_user_id = ?2")
    .bind(id, authorId)
    .run();

  return (result.meta.changes ?? 0) > 0;
}

/** The last scrap two people exchanged, to jog the memory of who is writing. */
export async function findLastScrapBetween(
  db: D1Database,
  oneId: string,
  otherId: string,
): Promise<{ message: string; authorName: string } | null> {
  const row = await db
    .prepare(
      `
      SELECT
        scraps.message,
        COALESCE(profiles.display_name, users.name, users.username) AS author_name
      FROM scraps
      INNER JOIN users ON users.id = scraps.author_user_id
      INNER JOIN profiles ON profiles.user_id = users.id
      WHERE scraps.deleted_at IS NULL
        AND (
          (scraps.profile_user_id = ?1 AND scraps.author_user_id = ?2)
          OR (scraps.profile_user_id = ?2 AND scraps.author_user_id = ?1)
        )
      ORDER BY scraps.created_at DESC
      LIMIT 1
    `,
    )
    .bind(oneId, otherId)
    .first<{ message: string; author_name: string }>();

  return row ? { message: row.message, authorName: row.author_name } : null;
}

/**
 * Sends a testimonial to the moderators. Whoever it is about can report it even
 * before accepting, and it leaves their page; anyone else, only what they see.
 */
export async function reportTestimonial(
  db: D1Database,
  input: { id: string; reporterId: string; reason: ReportReason },
  now: Date = new Date(),
): Promise<"reported" | "not_found" | "own" | "rate_limited"> {
  const row = await db
    .prepare(
      "SELECT message, status, from_user_id, to_user_id FROM testimonials WHERE id = ?1",
    )
    .bind(input.id)
    .first<{
      message: string;
      status: string;
      from_user_id: string;
      to_user_id: string;
    }>();
  const isOwner = row?.to_user_id === input.reporterId;

  if (row && row.from_user_id === input.reporterId) {
    return "own";
  }

  if (!row || (!isOwner && row.status !== "accepted")) {
    return "not_found";
  }

  const recent = await db
    .prepare(
      "SELECT COUNT(*) AS total FROM testimonial_reports WHERE reporter_user_id = ?1 AND created_at > ?2",
    )
    .bind(input.reporterId, new Date(now.getTime() - DAY).toISOString())
    .first<{ total: number }>();

  if ((recent?.total ?? 0) >= REPORTS_PER_DAY) {
    return "rate_limited";
  }

  await db.batch([
    db
      .prepare(
        `
        INSERT INTO testimonial_reports (
          id, testimonial_id, author_user_id, page_user_id, reporter_user_id,
          reason, message, created_at
        )
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
        ON CONFLICT (testimonial_id, reporter_user_id, message) DO NOTHING
      `,
      )
      .bind(
        crypto.randomUUID(),
        input.id,
        row.from_user_id,
        row.to_user_id,
        input.reporterId,
        input.reason,
        row.message,
        now.toISOString(),
      ),
    ...(isOwner ? [declineStatement(db, input.id, input.reporterId)] : []),
  ]);

  return "reported";
}

/** The testimonials with open reports, the oldest report first. */
export async function listReportedTestimonials(
  db: D1Database,
): Promise<ReportedTestimonial[]> {
  const { results } = await db
    .prepare(
      `
      SELECT
        reports.testimonial_id,
        reports.message,
        GROUP_CONCAT(DISTINCT reports.reason) AS reasons,
        COUNT(*) AS reports,
        MIN(reports.created_at) AS first_reported_at,
        authors.username AS author_username,
        pages.slug AS page_slug,
        MAX(testimonials.id IS NULL) AS deleted
      FROM testimonial_reports AS reports
      INNER JOIN users AS authors ON authors.id = reports.author_user_id
      INNER JOIN profiles AS pages ON pages.user_id = reports.page_user_id
      LEFT JOIN testimonials
        ON testimonials.id = reports.testimonial_id
        AND testimonials.message = reports.message
      WHERE reports.resolved_at IS NULL
      GROUP BY reports.testimonial_id, reports.message
      ORDER BY first_reported_at
      LIMIT ?1
    `,
    )
    .bind(REPORTS_LIMIT)
    .all<{
      testimonial_id: string;
      message: string;
      reasons: string;
      reports: number;
      first_reported_at: string;
      author_username: string;
      page_slug: string;
      deleted: number;
    }>();

  return results.map((row) => ({
    testimonialId: row.testimonial_id,
    message: row.message,
    reasons: row.reasons.split(",").filter(isReportReason),
    reports: row.reports,
    firstReportedAt: row.first_reported_at,
    authorUsername: row.author_username,
    pageSlug: row.page_slug,
    deleted: row.deleted === 1,
  }));
}

/** Closes every open report about a testimonial, removing it or keeping it. */
export async function resolveTestimonialReports(
  db: D1Database,
  id: string,
  action: "remove" | "keep",
  now: Date = new Date(),
): Promise<boolean> {
  // The text goes only while it is one that was reported: a moderator acts on
  // reports, never on what nobody complained about.
  const removal = db
    .prepare(
      `
      DELETE FROM testimonials
      WHERE id = ?1 AND message IN (
        SELECT message FROM testimonial_reports
        WHERE testimonial_id = ?1 AND resolved_at IS NULL
      )
    `,
    )
    .bind(id);
  const closing = db
    .prepare(
      "UPDATE testimonial_reports SET resolved_at = ?2 WHERE testimonial_id = ?1 AND resolved_at IS NULL",
    )
    .bind(id, now.toISOString());
  const results = await db.batch(action === "remove" ? [removal, closing] : [closing]);

  return (results.at(-1)?.meta.changes ?? 0) > 0;
}

function declineStatement(db: D1Database, id: string, ownerId: string) {
  return db
    .prepare(
      `
      UPDATE testimonials
      SET status = 'declined', accepted_at = NULL
      WHERE id = ?1 AND to_user_id = ?2 AND status != 'declined'
    `,
    )
    .bind(id, ownerId);
}

function mapRow(row: TestimonialRow): TestimonialRecord {
  return {
    id: row.id,
    message: row.message,
    writtenAt: row.written_at,
    person: {
      username: row.username,
      name: row.name,
      avatarUrl: row.avatar_url,
      slug: row.slug,
    },
    accepted: row.status === "accepted",
  };
}
