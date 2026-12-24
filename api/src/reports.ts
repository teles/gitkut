const DAY = 24 * 60 * 60 * 1000;
/** How many scraps one person may report in a day. */
export const REPORTS_PER_DAY = 30;
/** How many a moderator sees at a time. */
export const REPORTS_LIMIT = 50;

const REPORT_REASONS = ["spam", "abuse", "other"] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

/** A reported scrap, with every open report about it in one place. */
export type ReportedScrap = {
  scrapId: string;
  message: string;
  reasons: ReportReason[];
  reports: number;
  firstReportedAt: string;
  authorUsername: string | null;
  /** Whose scrapbook it is on. */
  pageSlug: string;
  /** Its author or the owner of the page already deleted it. */
  deleted: boolean;
};

export function isReportReason(value: unknown): value is ReportReason {
  return REPORT_REASONS.some((reason) => reason === value);
}

/**
 * Reports a scrap. It stops being shown to the person who reported it; on
 * their own page it is removed for everyone, since they could delete it anyway.
 */
export async function reportScrap(
  db: D1Database,
  input: { scrapId: string; reporterId: string; reason: ReportReason },
  now: Date = new Date(),
): Promise<"reported" | "not_found" | "own_scrap" | "rate_limited"> {
  const scrap = await db
    .prepare(
      `
      SELECT message, author_user_id, profile_user_id
      FROM scraps
      WHERE id = ?1 AND deleted_at IS NULL
    `,
    )
    .bind(input.scrapId)
    .first<{
      message: string;
      author_user_id: string | null;
      profile_user_id: string;
    }>();

  if (!scrap) {
    return "not_found";
  }

  if (scrap.author_user_id === input.reporterId) {
    return "own_scrap";
  }

  const recent = await db
    .prepare(
      "SELECT COUNT(*) AS total FROM scrap_reports WHERE reporter_user_id = ?1 AND created_at > ?2",
    )
    .bind(input.reporterId, new Date(now.getTime() - DAY).toISOString())
    .first<{ total: number }>();

  if ((recent?.total ?? 0) >= REPORTS_PER_DAY) {
    return "rate_limited";
  }

  const at = now.toISOString();
  const statements = [
    db
      .prepare(
        `
        INSERT INTO scrap_reports (id, scrap_id, reporter_user_id, reason, message, created_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6)
        ON CONFLICT (scrap_id, reporter_user_id) DO NOTHING
      `,
      )
      .bind(
        crypto.randomUUID(),
        input.scrapId,
        input.reporterId,
        input.reason,
        scrap.message,
        at,
      ),
  ];

  if (scrap.profile_user_id === input.reporterId) {
    statements.push(eraseScrap(db, input.scrapId, at));
  }

  await db.batch(statements);

  return "reported";
}

/** The scraps with open reports, the oldest report first. */
export async function listReportedScraps(db: D1Database): Promise<ReportedScrap[]> {
  const { results } = await db
    .prepare(
      `
      SELECT
        scrap_reports.scrap_id,
        MIN(scrap_reports.message) AS message,
        GROUP_CONCAT(DISTINCT scrap_reports.reason) AS reasons,
        COUNT(*) AS reports,
        MIN(scrap_reports.created_at) AS first_reported_at,
        scraps.author_username,
        scraps.deleted_at,
        profiles.slug AS page_slug
      FROM scrap_reports
      INNER JOIN scraps ON scraps.id = scrap_reports.scrap_id
      INNER JOIN profiles ON profiles.user_id = scraps.profile_user_id
      WHERE scrap_reports.resolved_at IS NULL
      GROUP BY scrap_reports.scrap_id
      ORDER BY first_reported_at
      LIMIT ?1
    `,
    )
    .bind(REPORTS_LIMIT)
    .all<{
      scrap_id: string;
      message: string;
      reasons: string;
      reports: number;
      first_reported_at: string;
      author_username: string | null;
      deleted_at: string | null;
      page_slug: string;
    }>();

  return results.map((row) => ({
    scrapId: row.scrap_id,
    message: row.message,
    reasons: row.reasons.split(",").filter(isReportReason),
    reports: row.reports,
    firstReportedAt: row.first_reported_at,
    authorUsername: row.author_username,
    pageSlug: row.page_slug,
    deleted: row.deleted_at !== null,
  }));
}

/**
 * Closes every open report about a scrap, removing the scrap or keeping it. A
 * closed report no longer needs the text it kept, which is erased.
 */
export async function resolveReports(
  db: D1Database,
  scrapId: string,
  action: "remove" | "keep",
  now: Date = new Date(),
): Promise<boolean> {
  const open = await db
    .prepare("SELECT 1 FROM scrap_reports WHERE scrap_id = ?1 AND resolved_at IS NULL")
    .bind(scrapId)
    .first();

  // A moderator acts on reports only, never on any scrap they please.
  if (!open) {
    return false;
  }

  const at = now.toISOString();

  await db.batch([
    db
      .prepare(
        "UPDATE scrap_reports SET resolved_at = ?2, message = '' WHERE scrap_id = ?1 AND resolved_at IS NULL",
      )
      .bind(scrapId, at),
    ...(action === "remove" ? [eraseScrap(db, scrapId, at)] : []),
  ]);

  return true;
}

function eraseScrap(db: D1Database, scrapId: string, at: string): D1PreparedStatement {
  return db
    .prepare(
      "UPDATE scraps SET deleted_at = ?2, message = '' WHERE id = ?1 AND deleted_at IS NULL",
    )
    .bind(scrapId, at);
}
