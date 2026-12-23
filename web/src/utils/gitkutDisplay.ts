import type { GitkutRepo, GitkutRepoStats, GitkutUser } from "../types/gitkut";

export function formatCompactNumber(value: number, locale = "en"): string {
  return new Intl.NumberFormat(locale, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

// Pinned to UTC so the server render and the visitor's browser print the same
// day; a local time zone would make them disagree around midnight and break
// hydration.
export function formatGitkutDate(value: string, locale = "en"): string {
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

// Day and time on the reader's own clock. Only for the browser, after
// hydration: the server does not know the reader's time zone.
export function formatGitkutDateTime(
  value: string,
  locale = "en",
  timeZone?: string,
): string {
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  }).format(new Date(value));
}

export function getYearFromDate(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return String(date.getUTCFullYear());
}

export function getDisplayName(user: GitkutUser): string {
  return user.name?.trim() || user.username;
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function getPrimaryLanguage(repos: GitkutRepo[]): string | null {
  const counts = repos.reduce<Record<string, number>>((acc, repo) => {
    if (!repo.language) {
      return acc;
    }

    acc[repo.language] = (acc[repo.language] ?? 0) + 1;
    return acc;
  }, {});

  return (
    Object.entries(counts).sort(([, left], [, right]) => right - left)[0]?.[0] ?? null
  );
}

export function getTotalStars(repos: GitkutRepo[]): number {
  return repos.reduce((total, repo) => total + repo.stars, 0);
}

/**
 * The totals of a complete list of repositories. An empty list for someone who
 * has public repositories means GitHub did not answer, so there is no total.
 */
export function getRepoStats(
  repos: GitkutRepo[],
  publicRepos: number,
): GitkutRepoStats | null {
  if (repos.length === 0 && publicRepos > 0) {
    return null;
  }

  return { stars: getTotalStars(repos), mainLanguage: getPrimaryLanguage(repos) };
}
