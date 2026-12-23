import type { CardLocale } from "./cardLayout.js";
import type { FontMetrics } from "./fontMetrics.js";
import type { ReadmeScrap } from "./readmeScraps.js";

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
    scraps: "Scrapbook",
    noScraps: "No scraps here yet. Leave the first one!",
    invite: "leave me a scrap",
    inviteAt: (address: string) => `Leave me a scrap at ${address}`,
    mood: (mood: string) => `Mood: ${mood}`,
  },
  "pt-BR": {
    scraps: "Recados",
    noScraps: "Nenhum recado por aqui ainda. Deixe o primeiro!",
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

  return svg(
    CARD.width,
    CARD.height,
    `${clean(badge.name) || badge.username} - ${texts.inviteAt(`gitkut.com/${badge.slug}`)}`,
    `<clipPath id="r"><rect width="${CARD.width}" height="${CARD.height}" rx="12"/></clipPath><g clip-path="url(#r)"><rect width="${CARD.width}" height="${CARD.height}" fill="#f9f9ff"/><rect y="${stripY}" width="${CARD.width}" height="${CARD.strip}" fill="#a03b56"/></g><rect x=".5" y=".5" width="${CARD.width - 1}" height="${CARD.height - 1}" rx="11.5" fill="none" stroke="#b9c7e0"/>${picture}<rect ${frame} fill="none" stroke="#ff85a1" stroke-width="2"/>${line(name, TEXT_X, 35 + top, 22, "#111c2c", metrics)}${line(username, TEXT_X, 54 + top, 13, "#535f70", metrics)}${
      moodText
        ? `<rect x="${TEXT_X}" y="68" width="${round(measure(moodText, 13, metrics) + 20)}" height="28" rx="6" fill="#fff9db" stroke="#e5d48c"/>${line(moodText, TEXT_X + 10, 87, 13, "#554245", metrics)}`
        : ""
    }${stripText(badge, stripY, metrics)}`,
  );
}

const HEADER = 32;
const QUOTE = { avatar: 72, size: 16, lineHeight: 22, maxLines: 6 };
const BUBBLE = { avatar: 32, size: 13, lineHeight: 18, maxLines: 3 };
const BUBBLE_COLORS = [
  ["#d6e3f8", "#b9c7e0"],
  ["#fff9db", "#e5d48c"],
  ["#ffffff", "#b9c7e0"],
] as const;

/**
 * The scraps someone chose to show: one as a testimonial, more as a
 * conversation, none as an invitation. `avatars` go with the scraps, as data
 * URIs.
 */
export function buildScrapsBadge(
  badge: { slug: string; locale: CardLocale; scraps: ReadmeScrap[] },
  avatars: (string | null)[],
  metrics: FontMetrics,
): string {
  const texts = TEXTS[badge.locale];
  const [first] = badge.scraps;
  const body = !first
    ? emptyBody(texts.noScraps, metrics)
    : badge.scraps.length === 1
      ? quoteBody(first, avatars[0] ?? null, metrics)
      : bubblesBody(badge.scraps, avatars, metrics);
  const stripY = HEADER + body.height;
  const height = stripY + CARD.strip;
  // Read aloud by screen readers, which cannot get into the picture.
  const label = [
    texts.scraps,
    ...badge.scraps.map((scrap) => `${clean(scrap.name)}: ${clean(scrap.message)}`),
    texts.inviteAt(`gitkut.com/${badge.slug}`),
  ].join(" - ");

  return svg(
    CARD.width,
    height,
    label,
    `<clipPath id="r"><rect width="${CARD.width}" height="${height}" rx="12"/></clipPath><g clip-path="url(#r)"><rect width="${CARD.width}" height="${height}" fill="#f9f9ff"/><rect width="${CARD.width}" height="${HEADER}" fill="#d6e3f8"/><rect y="${stripY}" width="${CARD.width}" height="${CARD.strip}" fill="#a03b56"/></g><rect x=".5" y=".5" width="${CARD.width - 1}" height="${height - 1}" rx="11.5" fill="none" stroke="#b9c7e0"/><path d="M18 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-6l-4 4v-4h-2a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z" fill="#ffffff" stroke="#a03b56" stroke-width="1.5"/>${line(texts.scraps, 40, 21, 14, "#111c2c", metrics)}${body.content}${stripText(badge, stripY, metrics)}`,
  );
}

type Body = { height: number; content: string };

function emptyBody(message: string, metrics: FontMetrics): Body {
  const x = (CARD.width - measure(message, 14, metrics)) / 2;

  return {
    height: 76,
    content: `<rect x="16" y="${HEADER + 14}" width="${CARD.width - 32}" height="48" rx="8" fill="#fff9db" stroke="#e5d48c"/>${line(message, x, HEADER + 43, 14, "#554245", metrics)}`,
  };
}

function quoteBody(
  scrap: ReadmeScrap,
  avatar: string | null,
  metrics: FontMetrics,
): Body {
  const x = 16 + QUOTE.avatar + 16;
  const width = CARD.width - x - 16;
  const lines = wrapText(
    `“${clean(scrap.message)}”`,
    QUOTE.size,
    width,
    QUOTE.maxLines,
    metrics,
  );
  const textHeight = lines.length * QUOTE.lineHeight + 22;
  const height = Math.max(QUOTE.avatar, textHeight) + 32;
  const top = HEADER + (height - textHeight) / 2;

  return {
    height,
    content: `${portrait("q", avatar, 16, HEADER + 16, QUOTE.avatar)}${paragraph(lines, x, top + 16, QUOTE.size, QUOTE.lineHeight, metrics)}${signature(scrap, x, top + textHeight - 4, width, metrics)}`,
  };
}

function bubblesBody(
  scraps: ReadmeScrap[],
  avatars: (string | null)[],
  metrics: FontMetrics,
): Body {
  const x = 16 + BUBBLE.avatar + 14;
  const width = CARD.width - x - 16;
  let y = HEADER + 14;
  let content = "";

  scraps.forEach((scrap, index) => {
    const lines = wrapText(
      clean(scrap.message),
      BUBBLE.size,
      width - 24,
      BUBBLE.maxLines,
      metrics,
    );
    const height = 34 + lines.length * BUBBLE.lineHeight;
    const [fill, stroke] =
      BUBBLE_COLORS[index % BUBBLE_COLORS.length] ?? BUBBLE_COLORS[0];

    content += `${portrait(`b${index}`, avatars[index] ?? null, 16, y, BUBBLE.avatar)}<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="8" fill="${fill}" stroke="${stroke}"/><path d="M${x + 1} ${y + 10}l-7 6 7 6" fill="${fill}" stroke="${stroke}"/>${signature(scrap, x + 12, y + 20, width - 24, metrics)}${paragraph(lines, x + 12, y + 38, BUBBLE.size, BUBBLE.lineHeight, metrics)}`;
    y += height + 10;
  });

  return { height: y + 4 - HEADER, content };
}

function portrait(
  id: string,
  avatar: string | null,
  x: number,
  y: number,
  size: number,
): string {
  const frame = `x="${x}" y="${y}" width="${size}" height="${size}" rx="${size / 8}"`;
  const picture = avatar
    ? `<clipPath id="${id}"><rect ${frame}/></clipPath><image ${frame} preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})" href="${escapeXml(avatar)}"/>`
    : `<rect ${frame} fill="#ffd9df"/>`;

  return `${picture}<rect ${frame} fill="none" stroke="#ff85a1" stroke-width="1.5"/>`;
}

/** Who wrote it: the name, then the username if there is room. */
function signature(
  scrap: ReadmeScrap,
  x: number,
  y: number,
  width: number,
  metrics: FontMetrics,
): string {
  const name = shorten(clean(scrap.name) || scrap.username, 13, width, metrics);
  const nameWidth = measure(name, 13, metrics);
  const username = `@${scrap.username}`;
  const fits = nameWidth + 6 + measure(username, 12, metrics) <= width;

  return `${line(name, x, y, 13, "#a03b56", metrics)}${
    fits ? line(username, x + nameWidth + 6, y, 12, "#535f70", metrics) : ""
  }`;
}

function paragraph(
  lines: string[],
  x: number,
  top: number,
  size: number,
  lineHeight: number,
  metrics: FontMetrics,
): string {
  return lines
    .map((value, index) =>
      line(value, x, round(top + index * lineHeight), size, "#111c2c", metrics),
    )
    .join("");
}

/** Breaks a text into lines, cutting words that are too long for one. */
function wrapText(
  value: string,
  size: number,
  width: number,
  maxLines: number,
  metrics: FontMetrics,
): string[] {
  const lines: string[] = [];
  let current = "";

  for (const word of value.split(" ")) {
    const longer = current ? `${current} ${word}` : word;

    if (measure(longer, size, metrics) <= width) {
      current = longer;
      continue;
    }

    if (current) {
      lines.push(current);
    }

    current = "";

    for (const { segment } of new Intl.Segmenter().segment(word)) {
      if (current && measure(current + segment, size, metrics) > width) {
        lines.push(current);
        current = "";
      }

      current += segment;
    }
  }

  lines.push(current);

  if (lines.length <= maxLines) {
    return lines;
  }

  // The last line that fits says that there is more.
  const last = `${lines[maxLines - 1]} ${lines[maxLines]}`;

  return [
    ...lines.slice(0, maxLines - 1),
    measure(last, size, metrics) > width
      ? shorten(last, size, width, metrics)
      : `${last}…`,
  ];
}

/** The brand and the invitation on the burgundy strip of a card. */
function stripText(
  badge: { slug: string; locale: CardLocale },
  stripY: number,
  metrics: FontMetrics,
): string {
  const address = `gitkut.com/${badge.slug}`;
  const room = CARD.width - 32 - 70;
  const full = TEXTS[badge.locale].inviteAt(address);
  const invite = shorten(
    measure(full, 12, metrics) <= room ? full : address,
    12,
    room,
    metrics,
  );
  const x = CARD.width - 16 - measure(invite, 12, metrics);

  return `${line("Gitkut", 16, stripY + 22, 17, "#ffffff", metrics)}${line(invite, x, stripY + 20, 12, "#ffffff", metrics)}`;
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
