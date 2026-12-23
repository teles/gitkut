import type { RepoCacheStore } from "./publicRepos.js";

const KEEP_FOR_SECONDS = 7 * 24 * 60 * 60;
// Change it when the drawing changes, so old images stop being served.
const DESIGN_VERSION = "v1";

/**
 * The image of a card, drawn once for each thing it can say. Drawing costs far
 * more than anything else the API does, so whatever changes the picture is in
 * the key and nothing else is.
 */
export async function loadCardImage<Card>(
  card: Card,
  options: {
    render: (card: Card) => Promise<Uint8Array>;
    /** Keeps the images of one design apart from those of another. */
    design?: string;
    cache: RepoCacheStore | null;
    cacheOrigin: string;
  },
): Promise<ArrayBuffer> {
  const key = `${options.cacheOrigin}/__cache/cards/${options.design ?? DESIGN_VERSION}/${await hash(
    JSON.stringify(card),
  )}`;
  const cached = await options.cache?.match(key).catch(() => undefined);

  if (cached) {
    return cached.arrayBuffer();
  }

  const image = Uint8Array.from(await options.render(card)).buffer;

  await options.cache
    ?.put(
      key,
      new Response(image, {
        headers: {
          "Cache-Control": `public, max-age=${KEEP_FOR_SECONDS}`,
        },
      }),
    )
    .catch((cause: unknown) => {
      console.error("Failed to cache a card image.", cause);
    });

  return image;
}

async function hash(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));

  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
