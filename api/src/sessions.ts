export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

/**
 * Starts a session for the user and returns the id the browser must present.
 * The id is random and is never stored: the table keeps only its hash, so a
 * leaked copy of the database cannot be replayed as a session.
 */
export async function createSession(
  db: D1Database,
  userId: string,
  now: Date = new Date(),
): Promise<string> {
  const sessionId = generateSessionId();
  const expiresAt = new Date(now.getTime() + SESSION_MAX_AGE_SECONDS * 1000);

  await db.batch([
    // Expired rows are useless; logins are rare enough to sweep them here.
    db.prepare("DELETE FROM sessions WHERE expires_at <= ?1").bind(now.toISOString()),
    db
      .prepare(
        "INSERT INTO sessions (id_hash, user_id, created_at, expires_at) VALUES (?1, ?2, ?3, ?4)",
      )
      .bind(
        await hashSessionId(sessionId),
        userId,
        now.toISOString(),
        expiresAt.toISOString(),
      ),
  ]);

  return sessionId;
}

export async function deleteSession(db: D1Database, sessionId: string): Promise<void> {
  await db
    .prepare("DELETE FROM sessions WHERE id_hash = ?1")
    .bind(await hashSessionId(sessionId))
    .run();
}

export async function hashSessionId(sessionId: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(sessionId),
  );

  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function generateSessionId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));

  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}
