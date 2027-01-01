import { describe, expect, it, vi } from "vitest";
import { loadCardImage, type Drawing } from "./cardCache";
import type { RepoCacheStore } from "./publicRepos";

function createCache() {
  const kept: { key: string; maxAge: number }[] = [];
  const cache: RepoCacheStore = {
    async match() {
      return undefined;
    },
    async put(key, response) {
      kept.push({
        key,
        maxAge: Number(
          /max-age=(\d+)/.exec(response.headers.get("cache-control") ?? "")?.[1],
        ),
      });
    },
  };

  return { cache, kept };
}

const image = new Uint8Array([1, 2, 3]);

async function keptFor(drawing: Drawing): Promise<number | undefined> {
  const { cache, kept } = createCache();

  await loadCardImage(
    { slug: "teles" },
    {
      render: vi.fn(async () => drawing),
      cache,
      cacheOrigin: "https://api.gitkut.com",
    },
  );

  return kept[0]?.maxAge;
}

describe("loadCardImage", () => {
  it("keeps a drawing for a day, the time a changed photo may take to show", async () => {
    expect(await keptFor(image)).toBe(24 * 60 * 60);
    expect(await keptFor({ image, complete: true })).toBe(24 * 60 * 60);
  });

  it("keeps one that went without its photo for minutes only", async () => {
    expect(await keptFor({ image, complete: false })).toBe(5 * 60);
  });

  it("hands over the image either way", async () => {
    const drawn = await loadCardImage(
      { slug: "teles" },
      {
        render: async () => ({ image, complete: false }),
        cache: null,
        cacheOrigin: "https://api.gitkut.com",
      },
    );

    expect([...new Uint8Array(drawn.image)]).toEqual([1, 2, 3]);
    expect(drawn.complete).toBe(false);
  });
});
