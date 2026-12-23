export type BlockedPerson = {
  username: string;
  name: string;
  avatarUrl: string;
  blockedAt: string;
};

/** Which of two people blocked the other, seen by the first one. */
export async function findBlocks(
  db: D1Database,
  viewerId: string,
  otherId: string,
): Promise<{ blocking: boolean; blockedBy: boolean }> {
  const { results } = await db
    .prepare(
      `
      SELECT blocker_user_id
      FROM blocks
      WHERE (blocker_user_id = ?1 AND blocked_user_id = ?2)
         OR (blocker_user_id = ?2 AND blocked_user_id = ?1)
    `,
    )
    .bind(viewerId, otherId)
    .all<{ blocker_user_id: string }>();

  return {
    blocking: results.some((row) => row.blocker_user_id === viewerId),
    blockedBy: results.some((row) => row.blocker_user_id === otherId),
  };
}

/**
 * Blocks someone, ends whatever friendship or request the two had and takes
 * their scraps off the README card.
 */
export async function blockUser(
  db: D1Database,
  blockerId: string,
  blockedId: string,
  now: Date = new Date(),
): Promise<void> {
  const [low, high] =
    blockerId < blockedId ? [blockerId, blockedId] : [blockedId, blockerId];

  await db.batch([
    db
      .prepare(
        `
        INSERT INTO blocks (blocker_user_id, blocked_user_id, created_at)
        VALUES (?1, ?2, ?3)
        ON CONFLICT (blocker_user_id, blocked_user_id) DO NOTHING
      `,
      )
      .bind(blockerId, blockedId, now.toISOString()),
    db
      .prepare("DELETE FROM friendships WHERE user_low = ?1 AND user_high = ?2")
      .bind(low, high),
    db
      .prepare(
        "UPDATE scraps SET readme_at = NULL WHERE profile_user_id = ?1 AND author_user_id = ?2",
      )
      .bind(blockerId, blockedId),
  ]);
}

export async function unblockUser(
  db: D1Database,
  blockerId: string,
  blockedId: string,
): Promise<void> {
  await db
    .prepare("DELETE FROM blocks WHERE blocker_user_id = ?1 AND blocked_user_id = ?2")
    .bind(blockerId, blockedId)
    .run();
}

/** The people someone blocked, the latest first. */
export async function listBlocked(
  db: D1Database,
  blockerId: string,
): Promise<BlockedPerson[]> {
  const { results } = await db
    .prepare(
      `
      SELECT
        users.username,
        COALESCE(profiles.display_name, users.name, users.username) AS name,
        users.avatar_url,
        blocks.created_at
      FROM blocks
      INNER JOIN users ON users.id = blocks.blocked_user_id
      INNER JOIN profiles ON profiles.user_id = users.id
      WHERE blocks.blocker_user_id = ?1
      ORDER BY blocks.created_at DESC, users.username
    `,
    )
    .bind(blockerId)
    .all<{ username: string; name: string; avatar_url: string; created_at: string }>();

  return results.map((row) => ({
    username: row.username,
    name: row.name,
    avatarUrl: row.avatar_url,
    blockedAt: row.created_at,
  }));
}

export async function findUserIdByUsername(
  db: D1Database,
  username: string,
): Promise<string | null> {
  const row = await db
    .prepare("SELECT id FROM users WHERE LOWER(username) = LOWER(?1)")
    .bind(username)
    .first<{ id: string }>();

  return row?.id ?? null;
}
