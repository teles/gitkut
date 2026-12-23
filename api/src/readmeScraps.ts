/** How many scraps the README card holds. */
export const README_SCRAPS = 3;

export type ReadmeScrap = {
  message: string;
  name: string;
  username: string;
  avatarUrl: string | null;
};

/**
 * Puts a scrap on the owner's README card or takes it off. Only the owner of
 * the page can, and only for what someone else wrote.
 */
export async function setReadmeScrap(
  db: D1Database,
  input: { scrapId: string; ownerId: string; shown: boolean },
  now: Date = new Date(),
): Promise<"saved" | "not_found" | "full"> {
  const mine = await db
    .prepare(
      `
      SELECT readme_at
      FROM scraps
      WHERE id = ?1
        AND profile_user_id = ?2
        AND author_user_id != ?2
        AND deleted_at IS NULL
    `,
    )
    .bind(input.scrapId, input.ownerId)
    .first<{ readme_at: string | null }>();

  if (!mine) {
    return "not_found";
  }

  if ((mine.readme_at !== null) === input.shown) {
    return "saved";
  }

  if (!input.shown) {
    await db
      .prepare("UPDATE scraps SET readme_at = NULL WHERE id = ?1")
      .bind(input.scrapId)
      .run();

    return "saved";
  }

  // Counted in the same statement, so two clicks at once cannot pass the limit.
  const result = await db
    .prepare(
      `
      UPDATE scraps
      SET readme_at = ?3
      WHERE id = ?1
        AND (
          SELECT COUNT(*) FROM scraps AS shown
          WHERE shown.profile_user_id = ?2
            AND shown.readme_at IS NOT NULL
            AND shown.deleted_at IS NULL
        ) < ?4
    `,
    )
    .bind(input.scrapId, input.ownerId, now.toISOString(), README_SCRAPS)
    .run();

  return (result.meta.changes ?? 0) > 0 ? "saved" : "full";
}

/** The scraps someone chose for their README card, newest first. */
export async function listReadmeScraps(
  db: D1Database,
  ownerId: string,
): Promise<ReadmeScrap[]> {
  const { results } = await db
    .prepare(
      `
      SELECT
        scraps.message,
        COALESCE(profiles.display_name, users.name, users.username) AS name,
        users.username,
        users.avatar_url
      FROM scraps
      INNER JOIN users ON users.id = scraps.author_user_id
      LEFT JOIN profiles ON profiles.user_id = users.id
      WHERE scraps.profile_user_id = ?1
        AND scraps.readme_at IS NOT NULL
        AND scraps.deleted_at IS NULL
      ORDER BY scraps.created_at DESC, scraps.id DESC
      LIMIT ?2
    `,
    )
    .bind(ownerId, README_SCRAPS)
    .all<{
      message: string;
      name: string;
      username: string;
      avatar_url: string | null;
    }>();

  return results.map((row) => ({
    message: row.message,
    name: row.name,
    username: row.username,
    avatarUrl: row.avatar_url,
  }));
}
