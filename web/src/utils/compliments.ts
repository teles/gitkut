import type { GitkutCompliments } from "../types/gitkut";

/** The three things friends can say about someone, after Orkut's karma. */
export const COMPLIMENTS = [
  { name: "trusty", icon: "smile" },
  { name: "cool", icon: "ice" },
  { name: "sexy", icon: "heart" },
] as const;

export type ComplimentName = (typeof COMPLIMENTS)[number]["name"];
export type ComplimentLevel = 1 | 2 | 3;

export const COMPLIMENT_LEVELS: ComplimentLevel[] = [1, 2, 3];
export const NO_COMPLIMENTS: GitkutCompliments = { trusty: 0, cool: 0, sexy: 0 };

export function isComplimentLevel(level: number): level is ComplimentLevel {
  return level === 1 || level === 2 || level === 3;
}

/** The qualities a page has something to show for, in their usual order. */
export function shownCompliments(compliments: GitkutCompliments) {
  return COMPLIMENTS.flatMap(({ name, icon }) => {
    const level = compliments[name];

    return isComplimentLevel(level) ? [{ name, icon, level }] : [];
  });
}

/** Choosing a level again takes the compliment back. */
export function chooseLevel(
  given: GitkutCompliments,
  name: ComplimentName,
  level: ComplimentLevel,
): GitkutCompliments {
  return { ...given, [name]: given[name] === level ? 0 : level };
}
