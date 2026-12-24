import type { GitHubRepo } from "./github.js";
import { UNSAFE_CHARACTERS } from "./scraps.js";

export const PROFILE_LIMITS = {
  displayName: 60,
  bio: 500,
  mood: 40,
  currentlyHackingOn: 60,
  featuredRepos: 6,
};

/** What the owner writes about themselves, ready to be stored. */
export type ProfileTexts = {
  /** Null shows the name from GitHub. */
  displayName: string | null;
  /** Null shows the bio from GitHub. */
  bio: string | null;
  /** Empty shows no mood. */
  mood: string;
  /** Null hides the line. */
  currentlyHackingOn: string | null;
};

/** A chosen repository, as it was when the owner chose it. */
export type FeaturedRepo = { id: number; name: string; url: string };

/**
 * Cleans the texts of an edited profile. All four fields are required, so a
 * request that forgets one is refused instead of erasing it. Returns the name
 * of the first field that is missing or too long.
 */
export function normalizeProfileTexts(
  body: Record<string, unknown>,
): { texts: ProfileTexts } | { invalid: string } {
  const displayName = cleanLine(body.displayName, PROFILE_LIMITS.displayName);
  const bio = cleanParagraphs(body.bio, PROFILE_LIMITS.bio);
  const mood = cleanLine(body.mood, PROFILE_LIMITS.mood);
  const currentlyHackingOn = cleanLine(
    body.currentlyHackingOn,
    PROFILE_LIMITS.currentlyHackingOn,
  );

  if (displayName === undefined) {
    return { invalid: "displayName" };
  }

  if (bio === undefined) {
    return { invalid: "bio" };
  }

  if (mood === undefined) {
    return { invalid: "mood" };
  }

  if (currentlyHackingOn === undefined) {
    return { invalid: "currentlyHackingOn" };
  }

  return {
    texts: {
      displayName: displayName || null,
      bio: bio || null,
      mood,
      currentlyHackingOn: currentlyHackingOn || null,
    },
  };
}

/** The chosen repository ids in order, or null when the list is not valid. */
export function readFeaturedRepoIds(value: unknown): number[] | null {
  if (
    !Array.isArray(value) ||
    value.length > PROFILE_LIMITS.featuredRepos ||
    !value.every((id) => Number.isSafeInteger(id) && id > 0) ||
    new Set(value).size !== value.length
  ) {
    return null;
  }

  return value as number[];
}

/**
 * Matches chosen ids with repositories the person really has. A repository
 * they had already chosen stays valid even when GitHub no longer lists it.
 * Returns null when an id is neither.
 */
export function resolveFeaturedRepos(
  ids: number[],
  publicRepos: GitHubRepo[],
  alreadyChosen: FeaturedRepo[],
): FeaturedRepo[] | null {
  const known = new Map<number, FeaturedRepo>();

  for (const repo of alreadyChosen) {
    known.set(repo.id, repo);
  }

  for (const repo of publicRepos) {
    known.set(repo.id, { id: repo.id, name: repo.name, url: repo.html_url });
  }

  const chosen = ids.map((id) => known.get(id));

  return chosen.every((repo) => repo !== undefined) ? chosen : null;
}

export async function listFeaturedRepos(
  db: D1Database,
  userId: string,
): Promise<FeaturedRepo[]> {
  const { results } = await db
    .prepare(
      `
      SELECT repo_id, repo_name, repo_url
      FROM featured_repos
      WHERE user_id = ?1
      ORDER BY position
    `,
    )
    .bind(userId)
    .all<{ repo_id: number; repo_name: string; repo_url: string }>();

  return results.map((row) => ({
    id: row.repo_id,
    name: row.repo_name,
    url: row.repo_url,
  }));
}

/** Stores the whole profile at once: either all of it changes or none. */
export async function saveProfile(
  db: D1Database,
  userId: string,
  texts: ProfileTexts,
  featuredRepos: FeaturedRepo[],
  /** Undefined leaves the ones they have. */
  links?: string[],
): Promise<void> {
  const now = new Date().toISOString();

  await db.batch([
    db
      .prepare(
        `
        UPDATE profiles
        SET display_name = ?2,
            gitkut_bio = ?3,
            mood = ?4,
            currently_hacking_on = ?5,
            updated_at = ?6,
            links = COALESCE(?7, links)
        WHERE user_id = ?1
      `,
      )
      .bind(
        userId,
        texts.displayName,
        texts.bio,
        texts.mood,
        texts.currentlyHackingOn,
        now,
        links ? JSON.stringify(links) : null,
      ),
    db.prepare("DELETE FROM featured_repos WHERE user_id = ?1").bind(userId),
    ...featuredRepos.map((repo, position) =>
      db
        .prepare(
          `
          INSERT INTO featured_repos
            (user_id, repo_id, repo_name, repo_url, position, created_at)
          VALUES (?1, ?2, ?3, ?4, ?5, ?6)
        `,
        )
        .bind(userId, repo.id, repo.name, repo.url, position, now),
    ),
  ]);
}

/** Totals over every public repository, not only the ones a page shows. */
export function summarizeRepos(repos: GitHubRepo[]): {
  stars: number;
  mainLanguage: string | null;
} {
  const languages = new Map<string, number>();
  let stars = 0;

  for (const repo of repos) {
    stars += repo.stargazers_count;

    if (repo.language) {
      languages.set(repo.language, (languages.get(repo.language) ?? 0) + 1);
    }
  }

  const [main] = [...languages].sort(([, left], [, right]) => right - left);

  return { stars, mainLanguage: main?.[0] ?? null };
}

// Each cleaner returns undefined when the value is not text or is too long.
// Characters are counted as people see them, so an emoji is not worth two.
function cleanLine(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const line = value.replace(/\s+/g, " ").replace(UNSAFE_CHARACTERS, "").trim();

  return [...line].length <= max ? line : undefined;
}

function cleanParagraphs(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const text = value
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .replace(UNSAFE_CHARACTERS, "")
    .replace(/[ ]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return [...text].length <= max ? text : undefined;
}
