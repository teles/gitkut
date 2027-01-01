export const FRIENDS_PAGE_SIZE = 24;
export const FRIENDS_MAX_PAGE_SIZE = 48;
/** How many friend requests one person may send in a day. */
export const FRIEND_REQUESTS_PER_DAY = 50;
/** The open requests shown to someone at once. */
const INCOMING_REQUESTS_LIMIT = 50;
const SENT_REQUESTS_LIMIT = 100;
// D1 accepts at most 100 bound values in one statement.
const MAX_BOUND_VALUES = 90;

const DAY = 24 * 60 * 60 * 1000;

/**
 * Where two people stand, seen by one of them.
 * - self: it is the same person.
 * - sent: the viewer asked; the request is open (an ignored request still
 *   looks open to the one who sent it).
 * - received: the other person asked and the viewer has not answered.
 * - friends: both agreed.
 * - blocked: the viewer blocked the other person. Being blocked looks like none.
 */
export type Relation = "self" | "none" | "sent" | "received" | "friends" | "blocked";

export type FriendCard = {
  username: string;
  name: string;
  avatarUrl: string;
  /** Their public page, or null when their profile is private. */
  slug: string | null;
};

export type FriendRequestRecord = FriendCard & {
  createdAt: string;
  friendsInCommon: number;
};

export type SentRequestRecord = FriendCard & { createdAt: string };

export type SuggestionReason = "mutual" | "following" | "follower";

export type FriendSuggestion = FriendCard & {
  githubId: number;
  reason: SuggestionReason;
};

type FriendshipRow = {
  user_low: string;
  user_high: string;
  requester_user_id: string;
  status: "pending" | "ignored" | "accepted";
  created_at: string;
  accepted_at: string | null;
};

type CardRow = {
  username: string;
  name: string;
  avatar_url: string;
  slug: string | null;
};

// A person's card, with the name they use on Gitkut now.
export function cardColumns(users: string, profiles: string): string {
  return `
    ${users}.username AS username,
    COALESCE(${profiles}.display_name, ${users}.name, ${users}.username) AS name,
    ${users}.avatar_url AS avatar_url,
    CASE WHEN ${profiles}.is_public = 1 THEN ${profiles}.slug END AS slug
  `;
}

// The ids of everyone `?1` is friends with.
export const FRIEND_IDS_OF = (parameter: string) => `
  SELECT CASE WHEN user_low = ${parameter} THEN user_high ELSE user_low END AS id
  FROM friendships
  WHERE (user_low = ${parameter} OR user_high = ${parameter})
    AND status = 'accepted'
`;

function orderedPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

// Asking someone to be friends takes back having ignored them.
function changeOfMind(db: D1Database, userId: string, otherId: string) {
  return db
    .prepare(
      "DELETE FROM refusals WHERE kind = 'friend_request' AND user_id = ?1 AND refused_user_id = ?2",
    )
    .bind(userId, otherId);
}

export async function findFriendship(
  db: D1Database,
  a: string,
  b: string,
): Promise<FriendshipRow | null> {
  const [low, high] = orderedPair(a, b);

  return db
    .prepare("SELECT * FROM friendships WHERE user_low = ?1 AND user_high = ?2")
    .bind(low, high)
    .first<FriendshipRow>();
}

function relationOf(viewerId: string, row: FriendshipRow | null): Relation {
  if (!row) {
    return "none";
  }

  if (row.status === "accepted") {
    return "friends";
  }

  if (row.requester_user_id === viewerId) {
    return "sent";
  }

  // Someone who ignored a request sees no request at all; asking that person
  // to be friends accepts it.
  return row.status === "pending" ? "received" : "none";
}

export async function getRelation(
  db: D1Database,
  viewerId: string,
  otherId: string,
): Promise<{ relation: Relation; since: string | null }> {
  if (viewerId === otherId) {
    return { relation: "self", since: null };
  }

  const row = await findFriendship(db, viewerId, otherId);
  const relation = relationOf(viewerId, row);

  return {
    relation,
    since: relation === "friends" ? (row?.accepted_at ?? null) : null,
  };
}

export async function areFriends(
  db: D1Database,
  a: string,
  b: string,
): Promise<boolean> {
  return (await getRelation(db, a, b)).relation === "friends";
}

/**
 * Asks to be friends. When the other person had already asked, this accepts
 * their request instead. Returns where the two stand afterwards, and whether a
 * new request was sent (the only case the daily limit counts).
 */
export async function requestFriendship(
  db: D1Database,
  requesterId: string,
  otherId: string,
  now: Date = new Date(),
): Promise<{
  relation: Relation;
  since: string | null;
  requested: boolean;
  limited?: boolean;
}> {
  const row = await findFriendship(db, requesterId, otherId);
  const [low, high] = orderedPair(requesterId, otherId);
  const at = now.toISOString();

  if (!row) {
    const dayAgo = new Date(now.getTime() - DAY).toISOString();
    const results = await db.batch([
      // Someone the other person ignored before cannot undo that by cancelling
      // and asking again: the new request is ignored from the start, and looks
      // sent all the same. The daily limit is checked in the write itself, so
      // requests that race cannot both slip under a count read a moment before.
      db
        .prepare(
          `
          INSERT INTO friendships (user_low, user_high, requester_user_id, status, created_at)
          SELECT
            ?1, ?2, ?3,
            CASE WHEN EXISTS (
              SELECT 1 FROM refusals
              WHERE kind = 'friend_request' AND user_id = ?5 AND refused_user_id = ?3
            ) THEN 'ignored' ELSE 'pending' END,
            ?4
          WHERE (
            SELECT COUNT(*) FROM friend_request_log
            WHERE user_id = ?3 AND created_at > ?6
          ) < ?7
          ON CONFLICT (user_low, user_high) DO NOTHING
        `,
        )
        .bind(low, high, requesterId, at, otherId, dayAgo, FRIEND_REQUESTS_PER_DAY),
      changeOfMind(db, requesterId, otherId),
      db
        .prepare(
          `
          INSERT INTO friend_request_log (user_id, created_at)
          SELECT ?1, ?2
          WHERE (
            SELECT COUNT(*) FROM friend_request_log
            WHERE user_id = ?1 AND created_at > ?3
          ) < ?4
        `,
        )
        .bind(requesterId, at, dayAgo, FRIEND_REQUESTS_PER_DAY),
      db
        .prepare(
          "DELETE FROM friend_request_log WHERE user_id = ?1 AND created_at < ?2",
        )
        .bind(requesterId, dayAgo),
    ]);

    if ((results[2]?.meta.changes ?? 0) === 0) {
      // The limit was reached by a request that raced this one; nothing was
      // written. The route turns this into a 429.
      return { relation: "none", since: null, requested: false, limited: true };
    }

    return { relation: "sent", since: null, requested: true };
  }

  if (row.status !== "accepted" && row.requester_user_id !== requesterId) {
    await db.batch([
      db
        .prepare(
          `
          UPDATE friendships
          SET status = 'accepted', accepted_at = ?3
          WHERE user_low = ?1 AND user_high = ?2 AND status != 'accepted'
        `,
        )
        .bind(low, high, at),
      changeOfMind(db, requesterId, otherId),
    ]);

    return { relation: "friends", since: at, requested: false };
  }

  const relation = relationOf(requesterId, row);

  return {
    relation,
    since: relation === "friends" ? row.accepted_at : null,
    requested: false,
  };
}

/**
 * Undoes whatever is between two people, from one side: cancels a request the
 * actor sent, ends a friendship, or ignores a request the actor received.
 * Nobody is told about any of these.
 */
export async function removeFriendship(
  db: D1Database,
  actorId: string,
  otherId: string,
): Promise<{ relation: Relation }> {
  const row = await findFriendship(db, actorId, otherId);

  if (!row) {
    return { relation: "none" };
  }

  const [low, high] = orderedPair(actorId, otherId);

  if (row.status === "accepted" || row.requester_user_id === actorId) {
    await db
      .prepare("DELETE FROM friendships WHERE user_low = ?1 AND user_high = ?2")
      .bind(low, high)
      .run();
  } else {
    // A received request is ignored, not deleted, so the one who sent it
    // cannot tell and simply keeps waiting. That it was ignored is kept apart
    // from the request, which its sender can cancel and send again.
    await db.batch([
      db
        .prepare(
          "UPDATE friendships SET status = 'ignored' WHERE user_low = ?1 AND user_high = ?2",
        )
        .bind(low, high),
      db
        .prepare(
          `
          INSERT INTO refusals (kind, user_id, refused_user_id, created_at)
          VALUES ('friend_request', ?1, ?2, ?3)
          ON CONFLICT (kind, user_id, refused_user_id) DO NOTHING
        `,
        )
        .bind(actorId, otherId, new Date().toISOString()),
    ]);
  }

  return { relation: "none" };
}

/**
 * Seconds until the person may send another friend request, or 0. Requests
 * that were later cancelled still count.
 */
export async function friendRequestCooldownSeconds(
  db: D1Database,
  userId: string,
  now: Date = new Date(),
): Promise<number> {
  const row = await db
    .prepare(
      `
      SELECT COUNT(*) AS total, MIN(created_at) AS oldest
      FROM friend_request_log
      WHERE user_id = ?1 AND created_at > ?2
    `,
    )
    .bind(userId, new Date(now.getTime() - DAY).toISOString())
    .first<{ total: number; oldest: string | null }>();

  if (!row || row.total < FRIEND_REQUESTS_PER_DAY || !row.oldest) {
    return 0;
  }

  const freesAt = Date.parse(row.oldest) + DAY;

  return Math.max(1, Math.ceil((freesAt - now.getTime()) / 1000));
}

/** Someone's friends, A to Z. */
export async function listFriends(
  db: D1Database,
  userId: string,
  options: { page: number; pageSize: number; publicOnly: boolean },
): Promise<{ friends: FriendCard[]; total: number }> {
  const visibility = options.publicOnly ? "AND profiles.is_public = 1" : "";
  const offset = (options.page - 1) * options.pageSize;

  const [rows, count] = await db.batch([
    db
      .prepare(
        `
        SELECT ${cardColumns("users", "profiles")}
        FROM (${FRIEND_IDS_OF("?1")}) AS friends
        INNER JOIN users ON users.id = friends.id
        INNER JOIN profiles ON profiles.user_id = users.id
        WHERE 1 = 1 ${visibility}
        ORDER BY LOWER(name), users.username
        LIMIT ?2 OFFSET ?3
      `,
      )
      .bind(userId, options.pageSize, offset),
    db
      .prepare(
        `
        SELECT COUNT(*) AS total
        FROM (${FRIEND_IDS_OF("?1")}) AS friends
        INNER JOIN profiles ON profiles.user_id = friends.id
        WHERE 1 = 1 ${visibility}
      `,
      )
      .bind(userId),
  ]);

  return {
    friends: ((rows?.results ?? []) as CardRow[]).map(mapCard),
    total: (count?.results?.[0] as { total: number } | undefined)?.total ?? 0,
  };
}

/** The friends two people share, A to Z. Private profiles are left out. */
export async function friendsInCommon(
  db: D1Database,
  a: string,
  b: string,
  limit: number,
): Promise<{ friends: FriendCard[]; total: number }> {
  const shared = `
    SELECT mine.id
    FROM (${FRIEND_IDS_OF("?1")}) AS mine
    INNER JOIN (${FRIEND_IDS_OF("?2")}) AS theirs ON theirs.id = mine.id
  `;

  const [rows, count] = await db.batch([
    db
      .prepare(
        `
        SELECT ${cardColumns("users", "profiles")}
        FROM (${shared}) AS shared
        INNER JOIN users ON users.id = shared.id
        INNER JOIN profiles ON profiles.user_id = users.id
        WHERE profiles.is_public = 1
        ORDER BY LOWER(name), users.username
        LIMIT ?3
      `,
      )
      .bind(a, b, limit),
    db
      .prepare(
        `
        SELECT COUNT(*) AS total
        FROM (${shared}) AS shared
        INNER JOIN profiles ON profiles.user_id = shared.id
        WHERE profiles.is_public = 1
      `,
      )
      .bind(a, b),
  ]);

  return {
    friends: ((rows?.results ?? []) as CardRow[]).map(mapCard),
    total: (count?.results?.[0] as { total: number } | undefined)?.total ?? 0,
  };
}

export async function countFriendsInCommon(
  db: D1Database,
  a: string,
  b: string,
): Promise<number> {
  const row = await db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM (${FRIEND_IDS_OF("?1")}) AS mine
      INNER JOIN (${FRIEND_IDS_OF("?2")}) AS theirs ON theirs.id = mine.id
      INNER JOIN profiles ON profiles.user_id = mine.id
      WHERE profiles.is_public = 1
    `,
    )
    .bind(a, b)
    .first<{ total: number }>();

  return row?.total ?? 0;
}

/** Requests waiting for the user's answer, newest first. */
export async function listIncomingRequests(
  db: D1Database,
  userId: string,
): Promise<FriendRequestRecord[]> {
  const rows = await db
    .prepare(
      `
      SELECT
        ${cardColumns("users", "profiles")},
        friendships.created_at AS created_at,
        friendships.requester_user_id AS requester_id
      FROM friendships
      INNER JOIN users ON users.id = friendships.requester_user_id
      INNER JOIN profiles ON profiles.user_id = users.id
      WHERE (friendships.user_low = ?1 OR friendships.user_high = ?1)
        AND friendships.status = 'pending'
        AND friendships.requester_user_id != ?1
      ORDER BY friendships.created_at DESC
      LIMIT ?2
    `,
    )
    .bind(userId, INCOMING_REQUESTS_LIMIT)
    .all<CardRow & { created_at: string; requester_id: string }>();

  return Promise.all(
    (rows.results ?? []).map(async (row) => ({
      ...mapCard(row),
      createdAt: row.created_at,
      friendsInCommon: await countFriendsInCommon(db, userId, row.requester_id),
    })),
  );
}

/**
 * The requests the user sent that have no yes yet, newest first. An ignored
 * one is listed like any other: whoever sent it must not be able to tell.
 */
export async function listSentRequests(
  db: D1Database,
  userId: string,
): Promise<{ requests: SentRequestRecord[]; total: number }> {
  const [rows, count] = await db.batch([
    db
      .prepare(
        `
        SELECT
          ${cardColumns("users", "profiles")},
          friendships.created_at AS created_at
        FROM friendships
        INNER JOIN users ON users.id =
          CASE WHEN friendships.user_low = ?1
            THEN friendships.user_high ELSE friendships.user_low END
        INNER JOIN profiles ON profiles.user_id = users.id
        WHERE friendships.requester_user_id = ?1
          AND friendships.status != 'accepted'
        ORDER BY friendships.created_at DESC, users.username
        LIMIT ?2
      `,
      )
      .bind(userId, SENT_REQUESTS_LIMIT),
    db
      .prepare(
        `
        SELECT COUNT(*) AS total
        FROM friendships
        WHERE requester_user_id = ?1 AND status != 'accepted'
      `,
      )
      .bind(userId),
  ]);

  return {
    requests: ((rows?.results ?? []) as (CardRow & { created_at: string })[]).map(
      (row) => ({ ...mapCard(row), createdAt: row.created_at }),
    ),
    total: (count?.results?.[0] as { total: number } | undefined)?.total ?? 0,
  };
}

export async function countIncomingRequests(
  db: D1Database,
  userId: string,
): Promise<number> {
  const row = await db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM friendships
      WHERE (user_low = ?1 OR user_high = ?1)
        AND status = 'pending'
        AND requester_user_id != ?1
    `,
    )
    .bind(userId)
    .first<{ total: number }>();

  return row?.total ?? 0;
}

/**
 * The people on Gitkut whom the user follows on GitHub or who follow them,
 * leaving out anyone they already have something going on with. Each
 * suggestion says why it is there.
 */
export async function findSuggestions(
  db: D1Database,
  userId: string,
  follows: { following: number[]; followers: number[] },
): Promise<FriendSuggestion[]> {
  const following = new Set(follows.following);
  const followers = new Set(follows.followers);
  const ids = [...new Set([...following, ...followers])];

  if (ids.length === 0) {
    return [];
  }

  const chunks: number[][] = [];

  for (let index = 0; index < ids.length; index += MAX_BOUND_VALUES) {
    chunks.push(ids.slice(index, index + MAX_BOUND_VALUES));
  }

  const results = await db.batch(
    chunks.map((chunk) =>
      db
        .prepare(
          `
          SELECT ${cardColumns("users", "profiles")}, users.github_id AS github_id
          FROM users
          INNER JOIN profiles ON profiles.user_id = users.id
          WHERE users.github_id IN (${chunk.map((_, index) => `?${index + 2}`).join(", ")})
            AND users.id != ?1
            AND profiles.is_public = 1
            AND NOT EXISTS (
              SELECT 1 FROM friendships
              WHERE (user_low = ?1 AND user_high = users.id)
                 OR (user_high = ?1 AND user_low = users.id)
            )
            AND NOT EXISTS (
              SELECT 1 FROM blocks
              WHERE (blocker_user_id = ?1 AND blocked_user_id = users.id)
                 OR (blocker_user_id = users.id AND blocked_user_id = ?1)
            )
        `,
        )
        .bind(userId, ...chunk),
    ),
  );

  const rank: Record<SuggestionReason, number> = {
    mutual: 0,
    following: 1,
    follower: 2,
  };

  return results
    .flatMap((result) => (result.results ?? []) as (CardRow & { github_id: number })[])
    .map((row) => {
      const reason: SuggestionReason =
        following.has(row.github_id) && followers.has(row.github_id)
          ? "mutual"
          : following.has(row.github_id)
            ? "following"
            : "follower";

      return { ...mapCard(row), githubId: row.github_id, reason };
    })
    .sort(
      (left, right) =>
        rank[left.reason] - rank[right.reason] ||
        left.name.toLowerCase().localeCompare(right.name.toLowerCase()) ||
        left.username.localeCompare(right.username),
    );
}

/** How many of these GitHub accounts have a Gitkut account. */
export async function countGitkutUsersAmong(
  db: D1Database,
  githubIds: number[],
): Promise<number> {
  const ids = [...new Set(githubIds)];
  const chunks: number[][] = [];

  for (let index = 0; index < ids.length; index += MAX_BOUND_VALUES) {
    chunks.push(ids.slice(index, index + MAX_BOUND_VALUES));
  }

  if (chunks.length === 0) {
    return 0;
  }

  const results = await db.batch(
    chunks.map((chunk) =>
      db
        .prepare(
          `SELECT COUNT(*) AS total FROM users WHERE github_id IN (${chunk
            .map((_, index) => `?${index + 1}`)
            .join(", ")})`,
        )
        .bind(...chunk),
    ),
  );

  return results.reduce(
    (sum, result) =>
      sum + ((result.results?.[0] as { total: number } | undefined)?.total ?? 0),
    0,
  );
}

function mapCard(row: CardRow): FriendCard {
  return {
    username: row.username,
    name: row.name,
    avatarUrl: row.avatar_url,
    slug: row.slug,
  };
}
