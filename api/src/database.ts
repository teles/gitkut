import type { GitHubUser } from "./github.js";
import { pickLinks } from "./links.js";
import { hashSessionId } from "./sessions.js";
import { isReservedProfileSlug, profileSlugFromGitHubUsername } from "./slugs.js";

export type GitkutProfileRecord = {
  userId: string;
  githubId: number;
  username: string;
  name: string | null;
  avatarUrl: string;
  githubUrl: string;
  githubBio: string | null;
  location: string | null;
  publicRepos: number;
  followers: number;
  following: number;
  githubCreatedAt: string;
  slug: string;
  displayName: string | null;
  gitkutBio: string | null;
  mood: string;
  currentlyHackingOn: string | null;
  /** Where else to find them: https addresses, in their order. */
  links: string[];
  theme: string;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  /** When the GitHub fields of this user were last copied from GitHub. */
  githubSyncedAt: string;
  /** When the user last opened their scrapbook; null if they never did. */
  scrapsSeenAt: string | null;
  /** Who may write on their scrapbook. */
  scrapsPolicy: ScrapsPolicy;
  /** Whether the README of their .gitkut repository shows on their page. */
  showReadme: boolean;
  /** The language they use Gitkut in; null until it is known. */
  locale: ProfileLocale | null;
};

export type ScrapsPolicy = "anyone" | "friends";

export type ProfileLocale = "en" | "pt-BR";

// Where GitHub itself points for accounts that no longer exist.
const GONE_FROM_GITHUB_URL = "https://github.com/ghost";

export function isProfileLocale(value: unknown): value is ProfileLocale {
  return value === "en" || value === "pt-BR";
}

type GitkutProfileRow = {
  user_id: string;
  github_id: number;
  username: string;
  name: string | null;
  avatar_url: string;
  github_url: string;
  github_bio: string | null;
  location: string | null;
  public_repos: number;
  followers: number;
  following: number;
  github_created_at: string;
  slug: string;
  display_name: string | null;
  gitkut_bio: string | null;
  mood: string;
  currently_hacking_on: string | null;
  links: string;
  theme: string;
  is_public: number;
  profile_created_at: string;
  profile_updated_at: string;
  github_synced_at: string;
  scraps_seen_at: string | null;
  scraps_policy: string;
  show_readme: number;
  locale: string | null;
};

const PROFILE_COLUMNS = `
  users.id AS user_id,
  users.github_id,
  users.username,
  users.name,
  users.avatar_url,
  users.github_url,
  users.bio AS github_bio,
  users.location,
  users.public_repos,
  users.followers,
  users.following,
  users.github_created_at,
  users.updated_at AS github_synced_at,
  profiles.slug,
  profiles.display_name,
  profiles.gitkut_bio,
  profiles.mood,
  profiles.currently_hacking_on,
  profiles.links,
  profiles.theme,
  profiles.is_public,
  profiles.scraps_seen_at,
  profiles.scraps_policy,
  profiles.show_readme,
  profiles.locale,
  profiles.created_at AS profile_created_at,
  profiles.updated_at AS profile_updated_at
`;

/** Whether this GitHub account has signed in to Gitkut before. */
export async function hasGitkutUser(
  db: D1Database,
  githubId: number,
): Promise<boolean> {
  const row = await db
    .prepare("SELECT 1 AS found FROM users WHERE github_id = ?1")
    .bind(githubId)
    .first();

  return row !== null;
}

/**
 * The GitHub ids of other accounts that carry this username in our copy. GitHub
 * hands a username on once its owner renames the account or leaves, so the
 * copy of whoever had it before can be out of date.
 */
export async function findOtherHoldersOfUsername(
  db: D1Database,
  username: string,
  githubId: number,
): Promise<number[]> {
  const { results } = await db
    .prepare(
      "SELECT github_id FROM users WHERE LOWER(username) = LOWER(?1) AND github_id != ?2",
    )
    .bind(username, githubId)
    .all<{ github_id: number }>();

  return results.map((row) => row.github_id);
}

/**
 * Takes a username away from someone it no longer belongs to, when GitHub
 * cannot say what their name is now. What is left cannot be a GitHub username,
 * so nothing is read from GitHub under it.
 */
export async function vacateUsername(db: D1Database, githubId: number): Promise<void> {
  await db
    .prepare(
      `
      UPDATE users
      SET username = '-' || github_id, github_url = ?2, updated_at = ?3
      WHERE github_id = ?1
    `,
    )
    .bind(githubId, GONE_FROM_GITHUB_URL, new Date().toISOString())
    .run();
}

/** Says the GitHub fields were checked now, when there was nothing to copy. */
export async function touchGitHubUser(db: D1Database, githubId: number): Promise<void> {
  await db
    .prepare("UPDATE users SET updated_at = ?2 WHERE github_id = ?1")
    .bind(githubId, new Date().toISOString())
    .run();
}

/**
 * Renews the GitHub fields of someone who is on Gitkut. It never creates anyone:
 * it can run after the response, when the account may have just been deleted.
 */
export async function updateGitHubUser(
  db: D1Database,
  user: GitHubUser,
): Promise<void> {
  await db
    .prepare(
      `
      UPDATE users SET
        username = ?2,
        name = ?3,
        avatar_url = ?4,
        github_url = ?5,
        bio = ?6,
        location = ?7,
        public_repos = ?8,
        followers = ?9,
        following = ?10,
        github_created_at = ?11,
        updated_at = ?12
      WHERE github_id = ?1
    `,
    )
    .bind(
      user.id,
      user.login,
      user.name,
      user.avatar_url,
      user.html_url,
      user.bio,
      user.location,
      user.public_repos,
      user.followers,
      user.following,
      user.created_at,
      new Date().toISOString(),
    )
    .run();
}

/**
 * Copies the GitHub fields Gitkut shows into D1 and creates the Gitkut profile
 * on the first visit.
 */
export async function syncGitHubUserWithD1(
  db: D1Database | undefined,
  user: GitHubUser,
): Promise<void> {
  if (!db) {
    return;
  }

  const now = new Date().toISOString();
  const userId = getGitkutUserId(user.id);
  const hasPage = await db
    .prepare("SELECT 1 FROM profiles WHERE user_id = ?1")
    .bind(userId)
    .first();
  // Someone who has a page keeps its address, whatever their username is now.
  const slug = hasPage ? null : await freeProfileSlug(db, user.login);

  await db.batch([
    db
      .prepare(
        `
        INSERT INTO users (
          id,
          github_id,
          username,
          name,
          avatar_url,
          github_url,
          bio,
          location,
          public_repos,
          followers,
          following,
          github_created_at,
          created_at,
          updated_at
        )
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?13)
        ON CONFLICT(github_id) DO UPDATE SET
          username = excluded.username,
          name = excluded.name,
          avatar_url = excluded.avatar_url,
          github_url = excluded.github_url,
          bio = excluded.bio,
          location = excluded.location,
          public_repos = excluded.public_repos,
          followers = excluded.followers,
          following = excluded.following,
          github_created_at = excluded.github_created_at,
          updated_at = excluded.updated_at
      `,
      )
      .bind(
        userId,
        user.id,
        user.login,
        user.name,
        user.avatar_url,
        user.html_url,
        user.bio,
        user.location,
        user.public_repos,
        user.followers,
        user.following,
        user.created_at,
        now,
      ),
    ...(slug
      ? [
          db
            .prepare(
              `
              INSERT INTO profiles (
                user_id,
                slug,
                display_name,
                gitkut_bio,
                mood,
                theme,
                is_public,
                created_at,
                updated_at
              )
              VALUES (?1, ?2, ?3, ?4, 'Hacking', 'classic-blue', 1, ?5, ?5)
              ON CONFLICT(user_id) DO NOTHING
            `,
            )
            .bind(userId, slug, user.name ?? user.login, user.bio, now),
        ]
      : []),
  ]);
}

/**
 * The address of a new page: the GitHub username, or the next free one after it.
 * The username may have belonged to someone else before, whose page stays
 * where it was.
 */
async function freeProfileSlug(db: D1Database, username: string): Promise<string> {
  const natural = profileSlugFromGitHubUsername(username);
  const { results } = await db
    .prepare("SELECT slug FROM profiles WHERE slug = ?1 OR slug LIKE ?1 || '-%'")
    .bind(natural)
    .all<{ slug: string }>();
  const taken = new Set(results.map((row) => row.slug));

  if (!taken.has(natural)) {
    return natural;
  }

  for (let number = 2; ; number += 1) {
    const candidate = `${natural}-${number}`;

    if (!taken.has(candidate) && !isReservedProfileSlug(candidate)) {
      return candidate;
    }
  }
}

export async function findGitkutProfileByGitHubId(
  db: D1Database | undefined,
  githubId: number,
): Promise<GitkutProfileRecord | null> {
  if (!db) {
    return null;
  }

  const row = await db
    .prepare(
      `
      SELECT ${PROFILE_COLUMNS}
      FROM users
      INNER JOIN profiles ON profiles.user_id = users.id
      WHERE users.github_id = ?1
    `,
    )
    .bind(githubId)
    .first<GitkutProfileRow>();

  return row ? mapProfileRow(row) : null;
}

/**
 * Resolves the session id a browser presented to the profile of its user, or
 * to null when the session does not exist or has expired.
 */
export async function findGitkutProfileBySessionId(
  db: D1Database | undefined,
  sessionId: string,
  now: Date = new Date(),
): Promise<GitkutProfileRecord | null> {
  if (!db) {
    return null;
  }

  const row = await db
    .prepare(
      `
      SELECT ${PROFILE_COLUMNS}
      FROM sessions
      INNER JOIN users ON users.id = sessions.user_id
      INNER JOIN profiles ON profiles.user_id = users.id
      WHERE sessions.id_hash = ?1
        AND sessions.expires_at > ?2
    `,
    )
    .bind(await hashSessionId(sessionId), now.toISOString())
    .first<GitkutProfileRow>();

  return row ? mapProfileRow(row) : null;
}

export async function findPublicGitkutProfileBySlug(
  db: D1Database | undefined,
  slug: string,
): Promise<GitkutProfileRecord | null> {
  if (!db) {
    return null;
  }

  const row = await db
    .prepare(
      `
      SELECT ${PROFILE_COLUMNS}
      FROM profiles
      INNER JOIN users ON users.id = profiles.user_id
      WHERE profiles.slug = ?1
        AND profiles.is_public = 1
    `,
    )
    .bind(slug)
    .first<GitkutProfileRow>();

  return row ? mapProfileRow(row) : null;
}

export function getGitkutUserId(githubId: number): string {
  return `github:${githubId}`;
}

function mapProfileRow(row: GitkutProfileRow): GitkutProfileRecord {
  return {
    userId: row.user_id,
    githubId: row.github_id,
    username: row.username,
    name: row.name,
    avatarUrl: row.avatar_url,
    githubUrl: row.github_url,
    githubBio: row.github_bio,
    location: row.location,
    publicRepos: row.public_repos,
    followers: row.followers,
    following: row.following,
    githubCreatedAt: row.github_created_at,
    slug: row.slug,
    displayName: row.display_name,
    gitkutBio: row.gitkut_bio,
    mood: row.mood,
    currentlyHackingOn: row.currently_hacking_on,
    links: pickLinks(JSON.parse(row.links) as unknown[]),
    theme: row.theme,
    isPublic: row.is_public === 1,
    createdAt: row.profile_created_at,
    updatedAt: row.profile_updated_at,
    githubSyncedAt: row.github_synced_at,
    scrapsSeenAt: row.scraps_seen_at,
    scrapsPolicy: row.scraps_policy === "friends" ? "friends" : "anyone",
    showReadme: row.show_readme === 1,
    locale: isProfileLocale(row.locale) ? row.locale : null,
  };
}

export async function setScrapsPolicy(
  db: D1Database,
  userId: string,
  policy: ScrapsPolicy,
): Promise<void> {
  await db
    .prepare("UPDATE profiles SET scraps_policy = ?2 WHERE user_id = ?1")
    .bind(userId, policy)
    .run();
}

export async function setShowReadme(
  db: D1Database,
  userId: string,
  show: boolean,
): Promise<void> {
  await db
    .prepare("UPDATE profiles SET show_readme = ?2 WHERE user_id = ?1")
    .bind(userId, show ? 1 : 0)
    .run();
}

/** Also touches the profile, so a shared link asks for a new image. */
export async function setProfileLocale(
  db: D1Database,
  userId: string,
  locale: ProfileLocale,
): Promise<void> {
  await db
    .prepare("UPDATE profiles SET locale = ?2, updated_at = ?3 WHERE user_id = ?1")
    .bind(userId, locale, new Date().toISOString())
    .run();
}
