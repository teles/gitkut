import { getGitkutUserId } from "./database.js";
import type { GitHubAccount } from "./github.js";

/** Open invites one person may have. Cancelling one makes room. */
export const OPEN_INVITES_LIMIT = 100;
// More than anyone is likely to have waiting for them on their first visit.
const SETTLED_AT_ONCE = 200;

export type Invite = {
  username: string;
  name: string;
  avatarUrl: string;
  createdAt: string;
};

/**
 * Keeps an invite for a GitHub account. It counts as a friend request sent
 * today, so inviting is no way around that limit.
 */
export async function createInvite(
  db: D1Database,
  inviterId: string,
  account: GitHubAccount,
  now: Date = new Date(),
): Promise<"created" | "exists" | "full"> {
  const { results } = await db
    .prepare("SELECT invitee_github_id AS id FROM invites WHERE inviter_user_id = ?1")
    .bind(inviterId)
    .all<{ id: number }>();

  if (results.some(({ id }) => id === account.id)) {
    return "exists";
  }

  if (results.length >= OPEN_INVITES_LIMIT) {
    return "full";
  }

  const at = now.toISOString();

  await db.batch([
    db
      .prepare(
        `
        INSERT INTO invites (
          inviter_user_id, invitee_github_id, invitee_username, invitee_name,
          invitee_avatar_url, created_at
        )
        VALUES (?1, ?2, ?3, ?4, ?5, ?6)
        ON CONFLICT (inviter_user_id, invitee_github_id) DO NOTHING
      `,
      )
      .bind(inviterId, account.id, account.login, account.name, account.avatar_url, at),
    db
      .prepare("INSERT INTO friend_request_log (user_id, created_at) VALUES (?1, ?2)")
      .bind(inviterId, at),
  ]);

  return "created";
}

/** The invites nobody has answered yet, the latest first. */
export async function listInvites(
  db: D1Database,
  inviterId: string,
): Promise<Invite[]> {
  const { results } = await db
    .prepare(
      `
      SELECT invitee_username, invitee_name, invitee_avatar_url, created_at
      FROM invites
      WHERE inviter_user_id = ?1
      ORDER BY created_at DESC, invitee_username
    `,
    )
    .bind(inviterId)
    .all<{
      invitee_username: string;
      invitee_name: string | null;
      invitee_avatar_url: string;
      created_at: string;
    }>();

  return results.map((row) => ({
    username: row.invitee_username,
    name: row.invitee_name || row.invitee_username,
    avatarUrl: row.invitee_avatar_url,
    createdAt: row.created_at,
  }));
}

export async function cancelInvite(
  db: D1Database,
  inviterId: string,
  username: string,
): Promise<void> {
  await db
    .prepare(
      "DELETE FROM invites WHERE inviter_user_id = ?1 AND LOWER(invitee_username) = LOWER(?2)",
    )
    .bind(inviterId, username)
    .run();
}

/**
 * Turns the invites waiting for someone into what they stand for, on their
 * first visit. The one whose link they came through becomes a friend: the page
 * said so before they signed in. The others become friend requests to answer.
 * Returns the address of the new friend, if there is one.
 */
export async function settleInvites(
  db: D1Database,
  githubId: number,
  cameThrough: string | null,
  now: Date = new Date(),
): Promise<string | null> {
  const userId = getGitkutUserId(githubId);
  const { results } = await db
    .prepare(
      `
      SELECT invites.inviter_user_id AS inviter, invites.created_at, profiles.slug
      FROM invites
      INNER JOIN profiles ON profiles.user_id = invites.inviter_user_id
      WHERE invites.invitee_github_id = ?1
        AND invites.inviter_user_id != ?2
        AND NOT EXISTS (
          SELECT 1 FROM blocks
          WHERE (blocker_user_id = ?2 AND blocked_user_id = invites.inviter_user_id)
             OR (blocker_user_id = invites.inviter_user_id AND blocked_user_id = ?2)
        )
      ORDER BY profiles.slug = ?3 DESC, invites.created_at DESC
      LIMIT ?4
    `,
    )
    .bind(githubId, userId, cameThrough ?? "", SETTLED_AT_ONCE)
    .all<{ inviter: string; created_at: string; slug: string }>();

  let friend: string | null = null;
  const at = now.toISOString();
  const statements = results.map(({ inviter, created_at, slug }) => {
    const accepted = slug === cameThrough;
    const [low, high] = inviter < userId ? [inviter, userId] : [userId, inviter];

    if (accepted) {
      friend = slug;
    }

    return db
      .prepare(
        `
        INSERT INTO friendships (
          user_low, user_high, requester_user_id, status, created_at, accepted_at
        )
        VALUES (?1, ?2, ?3, ?4, ?5, ?6)
        ON CONFLICT (user_low, user_high) DO NOTHING
      `,
      )
      .bind(
        low,
        high,
        inviter,
        accepted ? "accepted" : "pending",
        created_at,
        accepted ? at : null,
      );
  });

  await db.batch([
    ...statements,
    db.prepare("DELETE FROM invites WHERE invitee_github_id = ?1").bind(githubId),
  ]);

  return friend;
}
