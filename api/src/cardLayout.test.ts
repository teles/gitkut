import { readFileSync } from "node:fs";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { loadAvatar } from "./avatar";
import {
  buildCardSvg,
  CARD_FONT,
  drawable,
  truncate,
  wrap,
  type ProfileCard,
} from "./cardLayout";
import { readFontMetrics } from "./fontMetrics";

const root = new URL("../", import.meta.url);
const font = new Uint8Array(readFileSync(new URL("assets/Arimo-Bold.ttf", root)));
const metrics = readFontMetrics(font.buffer);

const card: ProfileCard = {
  slug: "teles",
  username: "teles",
  name: "Teles",
  mood: "No embalo",
  repos: ["gitkut"],
  since: "2011",
  locale: "pt-BR",
  avatarUrl: "https://avatars.githubusercontent.com/u/762639?v=4",
};

describe("readFontMetrics", () => {
  it("knows which characters the font has and how wide they are", () => {
    expect(metrics.has("ã")).toBe(true);
    expect(metrics.has("Ж")).toBe(true);
    expect(metrics.has("山")).toBe(false);
    expect(metrics.width("W", 100)).toBeGreaterThan(metrics.width("i", 100) * 2);
    expect(metrics.width("ab", 50)).toBeCloseTo(metrics.width("ab", 100) / 2);
  });
});

describe("text on the card", () => {
  it("drops emoji, and drops the text when letters are missing", () => {
    expect(drawable("Café ☕🎉 e  código", metrics)).toBe("Café e código");
    expect(drawable("山田 Taro", metrics)).toBe("");
  });

  it("wraps and shortens to the width", () => {
    const width = metrics.width("Ana Maria", 40);

    expect(wrap("Ana Maria Lima", 40, width, 2, metrics)).toEqual([
      "Ana Maria",
      "Lima",
    ]);
    expect(wrap("Ana Maria Lima", 40, width, 1, metrics)).toBeNull();
    expect(truncate("Ana Maria", 40, width, metrics)).toBe("Ana Maria");

    const short = truncate("Ana Maria Lima", 40, width, metrics);

    expect(short.endsWith("…")).toBe(true);
    expect(metrics.width(short, 40)).toBeLessThanOrEqual(width);
  });

  it("uses the owner's language", () => {
    expect(buildCardSvg(card, null, metrics)).toContain("Humor: No embalo");
    expect(buildCardSvg(card, null, metrics)).toContain(
      "Deixe um recado em gitkut.com/teles",
    );
    expect(buildCardSvg({ ...card, locale: "en" }, null, metrics)).toContain(
      "Leave me a scrap at gitkut.com/teles",
    );
  });

  it("invites in the owner's language, without the rest of the page", () => {
    const svg = buildCardSvg({ ...card, invite: true }, null, metrics);

    for (const line of ["te convidou", "para o Gitkut", "Entre com o seu GitHub"]) {
      expect(svg).toContain(`>${line}<`);
    }
    expect(svg).not.toMatch(/Humor|>gitkut<|recado/);
    expect(
      buildCardSvg({ ...card, locale: "en", invite: true }, null, metrics),
    ).toContain(">invited you<");
  });

  it("escapes what people write", () => {
    const svg = buildCardSvg({ ...card, name: '<b a="1">&', mood: "" }, null, metrics);

    expect(svg).toContain("&lt;b a=&quot;1&quot;&gt;&amp;");
    expect(svg).not.toContain("<b ");
  });

  it("falls back to the username and leaves out an empty mood", () => {
    const svg = buildCardSvg(
      { ...card, name: "山田", mood: "", repos: [] },
      null,
      metrics,
    );

    expect(svg).toContain(">teles<");
    expect(svg).not.toContain("Humor");
    expect(svg).toContain("No GitHub desde 2011");
  });
});

describe("the image", () => {
  beforeAll(async () => {
    await initWasm(
      readFileSync(new URL("node_modules/@resvg/resvg-wasm/index_bg.wasm", root)),
    );
  });

  it("is a 1200x630 PNG", () => {
    const image = new Resvg(buildCardSvg(card, null, metrics), {
      font: { fontBuffers: [font], defaultFontFamily: CARD_FONT },
    }).render();

    expect([image.width, image.height]).toEqual([1200, 630]);
    expect([...image.asPng().slice(1, 4)]).toEqual([80, 78, 71]);
  });
});

describe("loadAvatar", () => {
  it("only reads pictures from GitHub, and gives up quietly", async () => {
    const fetchMock = vi.fn(
      async (_url: string) =>
        new Response(new Uint8Array([1, 2, 3]), {
          headers: { "Content-Type": "image/png" },
        }),
    );

    vi.stubGlobal("fetch", fetchMock);

    expect(await loadAvatar(card.avatarUrl)).toBe("data:image/png;base64,AQID");
    expect(fetchMock.mock.calls[0]?.[0]).toContain("s=400");
    expect(await loadAvatar("https://evil.example/a.png")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockRejectedValueOnce(new Error("offline"));
    expect(await loadAvatar(card.avatarUrl)).toBeNull();

    vi.unstubAllGlobals();
  });
});
