import type { FontMetrics } from "./fontMetrics.js";

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;
export const CARD_FONT = "Arimo";
export const CARD_REPOS = 3;

export type CardLocale = "en" | "pt-BR";

/** What the image shown for a shared profile says. */
export type ProfileCard = {
  slug: string;
  username: string;
  name: string;
  mood: string;
  repos: string[];
  /** Year the GitHub account was created. */
  since: string | null;
  locale: CardLocale;
  avatarUrl: string;
  /** The card of an invite, which says little besides who invites. */
  invite?: true;
};

const TEXTS = {
  en: {
    mood: (mood: string) => `Mood: ${mood}`,
    since: (year: string) => `On GitHub since ${year}`,
    invite: (address: string) => `Leave me a scrap at ${address}`,
    invited: ["invited you", "to Gitkut"],
    place: "There is a place saved for you",
    enter: "Sign in with your GitHub",
  },
  "pt-BR": {
    mood: (mood: string) => `Humor: ${mood}`,
    since: (year: string) => `No GitHub desde ${year}`,
    invite: (address: string) => `Deixe um recado em ${address}`,
    invited: ["te convidou", "para o Gitkut"],
    place: "Tem um lugar guardado para você",
    enter: "Entre com o seu GitHub",
  },
} satisfies Record<CardLocale, unknown>;

const STRIP_HEIGHT = 104;
const AVATAR = { x: 64, size: 372 };
const TEXT_X = 492;
const TEXT_WIDTH = CARD_WIDTH - TEXT_X - 56;

type Block = { height: number; gapBefore: number; draw(top: number): string };

/**
 * Draws the card as SVG. `avatar` is a data URI, or null to draw initials. The
 * picture is seen shrunk in a chat, so there is little on it and it is large.
 */
export function buildCardSvg(
  card: ProfileCard,
  avatar: string | null,
  metrics: FontMetrics,
): string {
  const texts = TEXTS[card.locale];
  const name = drawable(card.name, metrics) || card.username;
  const mood = drawable(card.mood, metrics);
  const blocks: Block[] = [nameBlock(name, metrics)];

  if (card.invite) {
    blocks.push(
      ...texts.invited.map((line) => lineBlock(line, 74, "#a03b56", 10, metrics)),
      moodBlock(texts.place, metrics),
    );
  } else {
    blocks.push(lineBlock(`@${card.username}`, 40, "#535f70", 14, metrics));
  }

  if (mood && !card.invite) {
    blocks.push(moodBlock(texts.mood(mood), metrics));
  }

  if (card.invite) {
    // Nothing else: it is read in a second, in a chat.
  } else if (card.repos.length) {
    blocks.push(reposBlock(card.repos.slice(0, CARD_REPOS), metrics));
  } else if (card.since) {
    blocks.push(lineBlock(texts.since(card.since), 36, "#535f70", 28, metrics));
  }

  const contentHeight = CARD_HEIGHT - STRIP_HEIGHT;
  const total = blocks.reduce((sum, block) => sum + block.gapBefore + block.height, 0);
  let top = (contentHeight - total) / 2;
  let content = "";

  for (const block of blocks) {
    top += block.gapBefore;
    content += block.draw(top);
    top += block.height;
  }

  const avatarY = (contentHeight - AVATAR.size) / 2;
  const frame = `x="${AVATAR.x}" y="${avatarY}" width="${AVATAR.size}" height="${AVATAR.size}" rx="36"`;
  const picture = avatar
    ? `<clipPath id="avatar"><rect ${frame}/></clipPath><image x="${AVATAR.x}" y="${avatarY}" width="${AVATAR.size}" height="${AVATAR.size}" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatar)" href="${avatar}"/>`
    : `<rect ${frame} fill="#ffd9df"/>${text(
        initials(name),
        AVATAR.x + AVATAR.size / 2,
        avatarY + AVATAR.size / 2 + 54,
        150,
        "#a03b56",
        "middle",
      )}`;
  const stripY = CARD_HEIGHT - STRIP_HEIGHT;
  const address = `gitkut.com/${card.slug}`;
  const inviteWidth = CARD_WIDTH - 56 - 300;
  // A very long address drops the words before it instead of shrinking away.
  const invite = card.invite
    ? texts.enter
    : metrics.width(texts.invite(address), 28) <= inviteWidth
      ? texts.invite(address)
      : address;
  const inviteSize = fitSize(invite, inviteWidth, 38, 24, metrics);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}" font-family="${CARD_FONT}" font-weight="700"><rect width="${CARD_WIDTH}" height="${CARD_HEIGHT}" fill="#f9f9ff"/>${picture}<rect ${frame} fill="none" stroke="#ff85a1" stroke-width="8"/>${content}<rect y="${stripY}" width="${CARD_WIDTH}" height="${STRIP_HEIGHT}" fill="#a03b56"/>${text("Gitkut", 64, stripY + 71, 58, "#ffffff")}${text(invite, CARD_WIDTH - 56, stripY + 65, inviteSize, "#ffffff", "end")}</svg>`;
}

/**
 * The part of a text the font can draw. Emoji and symbols it lacks are left
 * out; a text with letters it lacks gives an empty string, because half a name
 * is worse than none.
 */
export function drawable(value: string, metrics: FontMetrics): string {
  let result = "";

  for (const character of value.normalize("NFC")) {
    if (/\s/.test(character)) {
      result += " ";
    } else if (metrics.has(character)) {
      result += character;
    } else if (/[\p{L}\p{N}]/u.test(character)) {
      return "";
    }
  }

  return result.replace(/ +/g, " ").trim();
}

/** Breaks a text into at most `maxLines` lines, or null when it needs more. */
export function wrap(
  value: string,
  size: number,
  width: number,
  maxLines: number,
  metrics: FontMetrics,
): string[] | null {
  const lines: string[] = [];
  let line = "";

  for (const word of value.split(" ")) {
    const longer = line ? `${line} ${word}` : word;

    if (metrics.width(longer, size) <= width) {
      line = longer;
    } else {
      if (!line || metrics.width(word, size) > width) {
        return null;
      }

      lines.push(line);
      line = word;
    }
  }

  lines.push(line);

  return lines.length <= maxLines ? lines : null;
}

/** Shortens a line with an ellipsis until it fits. */
export function truncate(
  value: string,
  size: number,
  width: number,
  metrics: FontMetrics,
): string {
  if (metrics.width(value, size) <= width) {
    return value;
  }

  const characters = [...value];

  while (
    characters.length &&
    metrics.width(`${characters.join("").trimEnd()}…`, size) > width
  ) {
    characters.pop();
  }

  return `${characters.join("").trimEnd()}…`;
}

function nameBlock(name: string, metrics: FontMetrics): Block {
  let size = 100;
  let lines = wrap(name, size, TEXT_WIDTH, 1, metrics);

  while (!lines && size > 52) {
    size -= 4;
    // Two lines only once a single one would have to be small.
    lines = wrap(name, size, TEXT_WIDTH, size <= 76 ? 2 : 1, metrics);
  }

  const shown = lines ?? [truncate(name, size, TEXT_WIDTH, metrics)];
  const lineHeight = size * 1.08;

  return {
    height: lineHeight * shown.length,
    gapBefore: 0,
    draw: (top) =>
      shown
        .map((line, index) =>
          text(line, TEXT_X, top + lineHeight * index + size * 0.86, size, "#111c2c"),
        )
        .join(""),
  };
}

function lineBlock(
  value: string,
  size: number,
  color: string,
  gapBefore: number,
  metrics: FontMetrics,
): Block {
  const fitted = fitSize(value, TEXT_WIDTH, size, 26, metrics);
  const line = truncate(value, fitted, TEXT_WIDTH, metrics);

  return {
    height: size,
    gapBefore,
    draw: (top) => text(line, TEXT_X, top + size * 0.82, fitted, color),
  };
}

function moodBlock(value: string, metrics: FontMetrics): Block {
  const padding = 28;
  const height = 84;
  const size = fitSize(value, TEXT_WIDTH - padding * 2, 42, 32, metrics);
  const line = truncate(value, size, TEXT_WIDTH - padding * 2, metrics);
  const width = metrics.width(line, size) + padding * 2;

  return {
    height,
    gapBefore: 30,
    draw: (top) =>
      `<rect x="${TEXT_X}" y="${top}" width="${width}" height="${height}" rx="14" fill="#fff9db" stroke="#e5d48c" stroke-width="3"/>${text(line, TEXT_X + padding, top + height / 2 + size * 0.35, size, "#554245")}`,
  };
}

// As many names as fit on one line; the first is shortened if it must be.
function reposBlock(repos: string[], metrics: FontMetrics): Block {
  const size = 32;
  const padding = 24;
  const gap = 14;
  const height = 60;
  const chips: { label: string; x: number; width: number }[] = [];
  let x = TEXT_X;

  for (const repo of repos) {
    const room = TEXT_X + TEXT_WIDTH - x - padding * 2;
    const label = chips.length === 0 ? truncate(repo, size, room, metrics) : repo;
    const labelWidth = metrics.width(label, size);

    if (labelWidth > room) {
      break;
    }

    chips.push({ label, x, width: labelWidth + padding * 2 });
    x += labelWidth + padding * 2 + gap;
  }

  return {
    height,
    gapBefore: 26,
    draw: (top) =>
      chips
        .map(
          (chip) =>
            `<rect x="${chip.x}" y="${top}" width="${chip.width}" height="${height}" rx="30" fill="#d6e3f8"/>${text(chip.label, chip.x + padding, top + height / 2 + size * 0.35, size, "#111c2c")}`,
        )
        .join(""),
  };
}

function fitSize(
  value: string,
  width: number,
  max: number,
  min: number,
  metrics: FontMetrics,
): number {
  const needed = (max * width) / Math.max(1, metrics.width(value, max));

  return Math.max(min, Math.min(max, Math.floor(needed)));
}

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((word) => [...word][0]?.toUpperCase() ?? "")
    .join("");
}

function text(
  value: string,
  x: number,
  y: number,
  size: number,
  color: string,
  anchor: "start" | "middle" | "end" = "start",
): string {
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${escapeXml(value)}</text>`;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
