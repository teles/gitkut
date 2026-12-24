import type { GitkutEditableProfile, GitkutProfileDraft } from "../types/gitkut";
import { MAX_LINKS } from "./links";
import { countCharacters } from "./scraps";

/** The same limits the API enforces. */
export const PROFILE_LIMITS = {
  displayName: 60,
  bio: 500,
  mood: 40,
  currentlyHackingOn: 60,
  featuredRepos: 6,
} as const;

export const EDIT_PROFILE_PATH = "/profile/edit";
export const ACCOUNT_PATH = "/profile/account";
export const REPORTS_PATH = "/admin/reports";

export function draftFromProfile(profile: GitkutEditableProfile): GitkutProfileDraft {
  return {
    displayName: profile.displayName ?? "",
    bio: profile.bio ?? "",
    mood: profile.mood,
    currentlyHackingOn: profile.currentlyHackingOn ?? "",
    featuredRepoIds: profile.featuredRepos.map((repo) => repo.id),
    links: [...profile.links],
  };
}

// What the database gives a new profile. Nobody chose it.
const INITIAL_MOOD = "Hacking";

/** The draft of someone filling in their page for the first time. */
export function firstDraft(profile: GitkutEditableProfile): GitkutProfileDraft {
  const draft = draftFromProfile(profile);

  return draft.mood === INITIAL_MOOD ? { ...draft, mood: "" } : draft;
}

export function isDraftValid(draft: GitkutProfileDraft): boolean {
  return (
    countCharacters(draft.displayName) <= PROFILE_LIMITS.displayName &&
    countCharacters(draft.bio) <= PROFILE_LIMITS.bio &&
    countCharacters(draft.mood) <= PROFILE_LIMITS.mood &&
    countCharacters(draft.currentlyHackingOn) <= PROFILE_LIMITS.currentlyHackingOn &&
    draft.featuredRepoIds.length <= PROFILE_LIMITS.featuredRepos &&
    draft.links.length <= MAX_LINKS
  );
}

export function draftsDiffer(
  left: GitkutProfileDraft,
  right: GitkutProfileDraft,
): boolean {
  return (
    left.displayName !== right.displayName ||
    left.bio !== right.bio ||
    left.mood !== right.mood ||
    left.currentlyHackingOn !== right.currentlyHackingOn ||
    left.featuredRepoIds.join() !== right.featuredRepoIds.join() ||
    left.links.join(" ") !== right.links.join(" ")
  );
}

/** Moves an item one place up (-1) or down (1); at the ends nothing changes. */
export function moveItem<T>(items: T[], index: number, step: -1 | 1): T[] {
  const target = index + step;

  if (index < 0 || index >= items.length || target < 0 || target >= items.length) {
    return items;
  }

  const moved = [...items];
  const [item] = moved.splice(index, 1);

  moved.splice(target, 0, item as T);

  return moved;
}

/** Repositories not chosen yet whose name or description has the text. */
export function searchRepos<
  T extends { id: number; name: string; description: string | null },
>(repos: T[], query: string, chosenIds: number[]): T[] {
  const text = query.trim().toLowerCase();

  return repos.filter(
    (repo) =>
      !chosenIds.includes(repo.id) &&
      (repo.name.toLowerCase().includes(text) ||
        Boolean(repo.description?.toLowerCase().includes(text))),
  );
}

export type ProfileErrorKey =
  | "editProfile.error.signedOut"
  | "editProfile.error.github"
  | "editProfile.error.generic";

/** Which message explains a failed attempt to save the profile. */
export function profileErrorKey(cause: unknown): ProfileErrorKey {
  const { status, code } = (
    typeof cause === "object" && cause !== null ? cause : {}
  ) as { status?: unknown; code?: unknown };

  if (status === 401) {
    return "editProfile.error.signedOut";
  }

  return code === "github_unavailable"
    ? "editProfile.error.github"
    : "editProfile.error.generic";
}
