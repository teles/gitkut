/**
 * Deletes someone's account: their profile, sessions, friendships, the scraps
 * on their page and the ones they wrote on other pages. Only the blocks other
 * people made against them remain, as a bare id.
 */
export async function deleteAccount(db: D1Database, userId: string): Promise<void> {
  await db.batch([
    // The database would keep these, without an author.
    db.prepare("DELETE FROM scraps WHERE author_user_id = ?1").bind(userId),
    // Everything else about the person refers to this row and goes with it.
    db.prepare("DELETE FROM users WHERE id = ?1").bind(userId),
  ]);
}
