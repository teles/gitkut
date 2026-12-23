import type { CardLocale } from "./cardLayout.js";
import type { FontMetrics } from "./fontMetrics.js";

/** What the badges people put in their README say. */
export type ProfileBadge = {
  slug: string;
  username: string;
  name: string;
  mood: string;
  locale: CardLocale;
  avatarUrl: string;
};

const TEXTS = {
  en: {
    invite: "leave me a scrap",
    inviteAt: (address: string) => `Leave me a scrap at ${address}`,
    mood: (mood: string) => `Mood: ${mood}`,
  },
  "pt-BR": {
    invite: "deixe um recado",
    inviteAt: (address: string) => `Deixe um recado em ${address}`,
    mood: (mood: string) => `Humor: ${mood}`,
  },
} satisfies Record<CardLocale, unknown>;

// The reader's own fonts draw these images, unlike the card of a shared link.
// Arial and the fonts that stand in for it have the widths of our Arimo file,
// and `textLength` holds any other font to the same width.
const FONTS = "Arial, Arimo, 'Liberation Sans', Helvetica, sans-serif";
// Room for a character our file cannot measure, such as an emoji.
const UNKNOWN_WIDTH = 1.3;

/** As tall as the usual README badges, so it lines up with them. */
export function buildSmallBadge(locale: CardLocale, metrics: FontMetrics): string {
  const size = 11;
  const padding = 7;
  const { invite } = TEXTS[locale];
  const brandWidth = Math.ceil(measure("Gitkut", size, metrics)) + padding * 2;
  const inviteWidth = Math.ceil(measure(invite, size, metrics)) + padding * 2;
  const width = brandWidth + inviteWidth;

  return svg(
    width,
    20,
    `Gitkut: ${invite}`,
    `<clipPath id="r"><rect width="${width}" height="20" rx="4"/></clipPath><g clip-path="url(#r)"><rect width="${width}" height="20" fill="#d6e3f8"/><rect width="${brandWidth}" height="20" fill="#a03b56"/></g>${line("Gitkut", padding, 14, size, "#ffffff", metrics)}${line(invite, brandWidth + padding, 14, size, "#111c2c", metrics)}`,
  );
}

const CARD = { width: 440, height: 148, strip: 32 };
const AVATAR = { x: 16, y: 16, size: 84 };
const TEXT_X = 118;
const TEXT_WIDTH = CARD.width - TEXT_X - 16;

/** The profile in miniature. `avatar` is a data URI, or null to do without. */
export function buildCardBadge(
  badge: ProfileBadge,
  avatar: string | null,
  metrics: FontMetrics,
): string {
  const texts = TEXTS[badge.locale];
  const name = shorten(clean(badge.name) || badge.username, 22, TEXT_WIDTH, metrics);
  const username = shorten(`@${badge.username}`, 13, TEXT_WIDTH, metrics);
  const mood = clean(badge.mood);
  const moodText = mood ? shorten(texts.mood(mood), 13, TEXT_WIDTH - 20, metrics) : "";
  // Without a mood the two lines sit in the middle of the picture.
  const top = moodText ? 0 : 16;
  const frame = `x="${AVATAR.x}" y="${AVATAR.y}" width="${AVATAR.size}" height="${AVATAR.size}" rx="10"`;
  const picture = avatar
    ? `<clipPath id="a"><rect ${frame}/></clipPath><image ${frame} preserveAspectRatio="xMidYMid slice" clip-path="url(#a)" href="${escapeXml(avatar)}"/>`
    : `<rect ${frame} fill="#ffd9df"/>`;
  const stripY = CARD.height - CARD.strip;
  const address = `gitkut.com/${badge.slug}`;
  const inviteRoom = CARD.width - 32 - 70;
  const full = texts.inviteAt(address);
  const invite = shorten(
    measure(full, 12, metrics) <= inviteRoom ? full : address,
    12,
    inviteRoom,
    metrics,
  );
  const inviteX = CARD.width - 16 - measure(invite, 12, metrics);

  return svg(
    CARD.width,
    CARD.height,
    `${clean(badge.name) || badge.username} - ${full}`,
    `<clipPath id="r"><rect width="${CARD.width}" height="${CARD.height}" rx="12"/></clipPath><g clip-path="url(#r)"><rect width="${CARD.width}" height="${CARD.height}" fill="#f9f9ff"/><rect y="${stripY}" width="${CARD.width}" height="${CARD.strip}" fill="#a03b56"/></g><rect x=".5" y=".5" width="${CARD.width - 1}" height="${CARD.height - 1}" rx="11.5" fill="none" stroke="#b9c7e0"/>${picture}<rect ${frame} fill="none" stroke="#ff85a1" stroke-width="2"/>${line(name, TEXT_X, 35 + top, 22, "#111c2c", metrics)}${line(username, TEXT_X, 54 + top, 13, "#535f70", metrics)}${
      moodText
        ? `<rect x="${TEXT_X}" y="68" width="${round(measure(moodText, 13, metrics) + 20)}" height="28" rx="6" fill="#fff9db" stroke="#e5d48c"/>${line(moodText, TEXT_X + 10, 87, 13, "#554245", metrics)}`
        : ""
    }${line("Gitkut", 16, stripY + 22, 17, "#ffffff", metrics)}${line(invite, inviteX, stripY + 20, 12, "#ffffff", metrics)}`,
  );
}

function svg(width: number, height: number, label: string, content: string): string {
  const title = escapeXml(label);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${title}" font-family="${FONTS}" font-weight="700"><title>${title}</title>${content}</svg>`;
}

function line(
  value: string,
  x: number,
  y: number,
  size: number,
  color: string,
  metrics: FontMetrics,
): string {
  // Only a width we know for sure may be forced on the reader's font.
  const known = [...value].every((character) => metrics.has(character));
  const length = known ? ` textLength="${round(measure(value, size, metrics))}"` : "";

  return `<text x="${round(x)}" y="${y}" font-size="${size}" fill="${color}"${length}>${escapeXml(value)}</text>`;
}

function measure(value: string, size: number, metrics: FontMetrics): number {
  return [...value].reduce(
    (sum, character) =>
      sum +
      (metrics.has(character) ? metrics.width(character, size) : size * UNKNOWN_WIDTH),
    0,
  );
}

function shorten(
  value: string,
  size: number,
  width: number,
  metrics: FontMetrics,
): string {
  if (measure(value, size, metrics) <= width) {
    return value;
  }

  // Whole graphemes, so an emoji made of several characters is not cut open.
  const parts = [...new Intl.Segmenter().segment(value)].map((part) => part.segment);

  while (parts.length && measure(`${parts.join("")}…`, size, metrics) > width) {
    parts.pop();
  }

  return `${parts.join("").trimEnd()}…`;
}

// One line, without the control characters and lone surrogates that would make
// the file invalid XML.
function clean(value: string): string {
  return value
    .normalize("NFC")
    .replace(/[\p{Cc}\p{Cs}\uFFFE\uFFFF]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
