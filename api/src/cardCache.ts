import type { RepoCacheStore } from "./publicRepos.js";

// Every image carries a photo from GitHub, and only its address is part of the
// key: a day is how long a changed photo may take to show.
const KEEP_FOR_SECONDS = 24 * 60 * 60;
// A drawing that went without a photo GitHub did not hand over in time is kept
// just long enough not to be drawn again by every request, then tried again.
export const KEEP_INCOMPLETE_FOR_SECONDS = 5 * 60;
// Change it when the drawing changes, so old images stop being served.
const DESIGN_VERSION = "v1";

/** What was drawn, and whether everything it needed arrived in time. */
export type Drawing = Uint8Array | { image: Uint8Array; complete: boolean };

/**
 * The image of a card, drawn once for each thing it can say. Drawing costs far
 * more than anything else the API does, so whatever changes the picture is in
 * the key and nothing else is.
 */
export async function loadCardImage<Card>(
  card: Card,
  options: {
    render: (card: Card) => Promise<Drawing>;
    /** Keeps the images of one design apart from those of another. */
    design?: string;
    cache: RepoCacheStore | null;
    cacheOrigin: string;
  },
): Promise<{ image: ArrayBuffer; complete: boolean }> {
  const key = `${options.cacheOrigin}/__cache/cards/${options.design ?? DESIGN_VERSION}/${await hash(
    JSON.stringify(card),
  )}`;
  const cached = await options.cache?.match(key).catch(() => undefined);

  if (cached) {
    // Whether the photo made it in is kept on the cached response, so a copy
    // served later is given the same short or long life as when it was drawn.
    return {
      image: await cached.arrayBuffer(),
      complete: cached.headers.get("x-gitkut-complete") !== "0",
    };
  }

  const drawing = await options.render(card);
  const complete = drawing instanceof Uint8Array || drawing.complete;
  const image = Uint8Array.from(
    drawing instanceof Uint8Array ? drawing : drawing.image,
  ).buffer;

  await options.cache
    ?.put(
      key,
      new Response(image, {
        headers: {
          "Cache-Control": `public, max-age=${
            complete ? KEEP_FOR_SECONDS : KEEP_INCOMPLETE_FOR_SECONDS
          }`,
          "x-gitkut-complete": complete ? "1" : "0",
        },
      }),
    )
    .catch((cause: unknown) => {
      console.error("Failed to cache a card image.", cause);
    });

  return { image, complete };
}

async function hash(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));

  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
