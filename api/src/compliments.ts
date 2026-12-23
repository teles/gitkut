/** The three things friends can say about someone, after Orkut's karma. */
export const COMPLIMENTS = ["trusty", "cool", "sexy"] as const;
export const COMPLIMENT_MAX = 3;

/** From 1 to 3 icons for each one, or 0 when there is none. */
export type Compliments = Record<(typeof COMPLIMENTS)[number], number>;

export const NO_COMPLIMENTS: Compliments = { trusty: 0, cool: 0, sexy: 0 };

/** Reads what a request sent, or null when it is not three whole numbers. */
export function parseCompliments(body: Record<string, unknown>): Compliments | null {
  const valid = COMPLIMENTS.every((name) => {
    const level = body[name];

    return (
      typeof level === "number" &&
      Number.isInteger(level) &&
      level >= 0 &&
      level <= COMPLIMENT_MAX
    );
  });

  return valid
    ? {
        trusty: body.trusty as number,
        cool: body.cool as number,
        sexy: body.sexy as number,
      }
    : null;
}

/**
 * What a page shows: the average of the friends who said something about each
 * quality. Whoever said nothing does not pull it down.
 */
export async function averageCompliments(
  db: D1Database,
  userId: string,
): Promise<Compliments> {
  const row = await db
    .prepare(
      `
      SELECT
        ROUND(AVG(NULLIF(trusty, 0))) AS trusty,
        ROUND(AVG(NULLIF(cool, 0))) AS cool,
        ROUND(AVG(NULLIF(sexy, 0))) AS sexy
      FROM compliments
      WHERE to_user_id = ?1
    `,
    )
    .bind(userId)
    .first<Record<keyof Compliments, number | null>>();

  return {
    trusty: row?.trusty ?? 0,
    cool: row?.cool ?? 0,
    sexy: row?.sexy ?? 0,
  };
}

/** What one person said about another. */
export async function findGivenCompliments(
  db: D1Database,
  fromId: string,
  toId: string,
): Promise<Compliments> {
  return (
    (await db
      .prepare(
        "SELECT trusty, cool, sexy FROM compliments WHERE to_user_id = ?1 AND from_user_id = ?2",
      )
      .bind(toId, fromId)
      .first<Compliments>()) ?? NO_COMPLIMENTS
  );
}

/**
 * Keeps what one friend thinks of another. The friendship is checked in the same
 * statement, so one that has just ended refuses it. Says whether it was kept.
 */
export async function giveCompliments(
  db: D1Database,
  fromId: string,
  toId: string,
  { trusty, cool, sexy }: Compliments,
): Promise<boolean> {
  const result = await db
    .prepare(
      `
      INSERT INTO compliments
        (user_low, user_high, from_user_id, to_user_id, trusty, cool, sexy)
      SELECT user_low, user_high, ?1, ?2, ?3, ?4, ?5
      FROM friendships
      WHERE user_low = MIN(?1, ?2)
        AND user_high = MAX(?1, ?2)
        AND status = 'accepted'
      ON CONFLICT (to_user_id, from_user_id) DO UPDATE SET
        trusty = excluded.trusty,
        cool = excluded.cool,
        sexy = excluded.sexy
    `,
    )
    .bind(fromId, toId, trusty, cool, sexy)
    .run();

  return (result.meta.changes ?? 0) > 0;
}
