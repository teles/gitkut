import { initWasm, Resvg } from "@resvg/resvg-wasm";
import resvgWasm from "@resvg/resvg-wasm/index_bg.wasm";
import arimoBold from "../assets/Arimo-Bold.ttf";
import { buildCardSvg, CARD_FONT, type ProfileCard } from "./cardLayout.js";
import { loadAvatar } from "./avatar.js";
import { readFontMetrics, type FontMetrics } from "./fontMetrics.js";

/** Widths of the text in the badges, which need the font but not the renderer. */
export const cardFontMetrics = () => readFontMetrics(arimoBold);

let ready: Promise<FontMetrics> | null = null;

// Only the Worker can load these modules, so this file is imported by index.ts
// alone and handed to the app; tests hand it something simpler.
export async function renderProfileCard(card: ProfileCard): Promise<Uint8Array> {
  ready ??= initWasm(resvgWasm).then(cardFontMetrics);

  const [metrics, avatar] = await Promise.all([ready, loadAvatar(card.avatarUrl)]);
  const renderer = new Resvg(buildCardSvg(card, avatar, metrics), {
    font: {
      fontBuffers: [new Uint8Array(arimoBold)],
      defaultFontFamily: CARD_FONT,
    },
  });

  try {
    const image = renderer.render();

    try {
      return image.asPng();
    } finally {
      image.free();
    }
  } finally {
    renderer.free();
  }
}
