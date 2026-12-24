import type { MessageKey } from "../i18n";
import { countCharacters } from "./scraps";

/** The same limit the API enforces. */
export const TESTIMONIAL_MAX_LENGTH = 1000;
/** Where someone answers the testimonials they got and sees the ones they wrote. */
export const TESTIMONIALS_PATH = "/testimonials";

export function testimonialsPath(slug: string, page = 1): string {
  const path = `/${slug}/testimonials`;

  return page > 1 ? `${path}?page=${page}` : path;
}

export function writeTestimonialPath(slug: string): string {
  return `/${slug}/testimonials/write`;
}

export function canSendTestimonial(text: string): boolean {
  const length = countCharacters(text);

  return length > 0 && length <= TESTIMONIAL_MAX_LENGTH;
}

// The helper only asks. What someone picks chooses the next question and is
// never turned into text: otherwise every testimonial would read the same.
export const QUIZ_STEPS = ["place", "met", "trait", "story", "last"] as const;
export const PLACES = ["work", "code", "study", "life"] as const;

export type QuizStep = (typeof QUIZ_STEPS)[number];
export type Place = (typeof PLACES)[number];
export type TextStep = Exclude<QuizStep, "place" | "trait">;

const TRAITS = {
  work: ["friday", "explains", "bug", "meeting"],
  code: ["review", "docs", "answers", "alive"],
  study: ["notes", "explains", "group", "deadline"],
  life: ["laugh", "listens", "late", "food"],
} as const;

export type Trait = (typeof TRAITS)[Place][number] | "other";

/** The options about a friend, which depend on where the two know each other from. */
export function traitsFor(place: Place | null): Trait[] {
  return [...TRAITS[place ?? "life"], "other"];
}

/**
 * The trait to keep when the place is picked again or skipped. The options
 * belong to the place, so one picked for another place is not an answer.
 */
export function traitAfterPlace(
  trait: Trait | null,
  from: Place | null,
  to: Place | null,
): Trait | null {
  return from === to ? trait : null;
}

export function isTextStep(step: QuizStep): step is TextStep {
  return step !== "place" && step !== "trait";
}

/** Ways to start each sentence, for whoever wants one. */
export function openersFor(step: TextStep, place: Place | null) {
  const openers = {
    met: ["testimonial.opener.met", "testimonial.opener.firstTime"],
    story: ["testimonial.opener.neverForget", "testimonial.opener.stuck"],
    last: [
      place === "work" || place === "code"
        ? "testimonial.opener.workWith"
        : "testimonial.opener.everybody",
      "testimonial.opener.thanks",
    ],
  } as const satisfies Record<TextStep, readonly MessageKey[]>;

  return openers[step];
}

/** "Ana Clara" is Ana in a question. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

/** An answer as a sentence, or nothing when the question was skipped. */
export function toSentence(opener: string, answer: string): string {
  const text = answer.trim();

  if (!text) {
    return "";
  }

  const sentence = opener ? `${opener} ${text}` : text;

  // Only a letter or a digit asks for a full stop: an emoji is an ending too.
  return /[\p{L}\p{N}]$/u.test(sentence) ? `${sentence}.` : sentence;
}

/** The draft: what was there before, then each answer in the order of the questions. */
export function composeDraft(
  before: string,
  answers: Partial<Record<TextStep, string>>,
): string {
  return [
    before.trim(),
    ...QUIZ_STEPS.map((step) => (isTextStep(step) ? answers[step] : "")),
  ]
    .filter(Boolean)
    .join(" ");
}

// Words that could be said of anybody. Checked in the browser, in both
// languages: people write in the one they like.
const CLICHES = [
  "dedicated",
  "hard-?\\s?working",
  "passionate",
  "proactive",
  "motivated",
  "team player",
  "results[- ]driven",
  "detail[- ]oriented",
  "great professional",
  "dedicad[oa]",
  "esforçad[oa]",
  "proativ[oa]",
  "comprometid[oa]",
  "diferenciad[oa]",
  "trabalha bem em equipe",
  "fora da curva",
  "(?:ótim[oa]|excelente|grande) profissional",
];
const CLICHE = new RegExp(`(?<![\\p{L}])(?:${CLICHES.join("|")})(?![\\p{L}])`, "giu");

/** The first worn-out expression in a text that was not waved away yet. */
export function findCliche(text: string, ignored: string[] = []): string | null {
  for (const [found] of text.matchAll(CLICHE)) {
    if (!ignored.includes(found.toLowerCase())) {
      return found;
    }
  }

  return null;
}

export type TestimonialErrorKey =
  | "testimonial.error.signedOut"
  | "testimonial.error.friendsOnly"
  | "testimonial.error.changed"
  | "testimonial.error.generic";

/** Which message explains an action on a testimonial that failed. */
export function testimonialErrorKey(cause: unknown): TestimonialErrorKey {
  const { status, code } = (
    typeof cause === "object" && cause !== null ? cause : {}
  ) as { status?: unknown; code?: unknown };

  if (status === 401) {
    return "testimonial.error.signedOut";
  }

  if (code === "friends_only") {
    return "testimonial.error.friendsOnly";
  }

  return code === "changed" ? "testimonial.error.changed" : "testimonial.error.generic";
}
