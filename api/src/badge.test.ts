import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildCardBadge,
  buildScrapsBadge,
  buildSmallBadge,
  type ProfileBadge,
} from "./badge";
import { readFontMetrics } from "./fontMetrics";

const font = new Uint8Array(
  readFileSync(new URL("../assets/Arimo-Bold.ttf", import.meta.url)),
);
const metrics = readFontMetrics(font.buffer);
const badge: ProfileBadge = {
  slug: "teles",
  username: "teles",
  name: "Teles",
  mood: "No embalo",
  locale: "pt-BR",
  avatarUrl: "https://avatars.githubusercontent.com/u/762639?v=4",
};
const card = (changes: Partial<ProfileBadge> = {}, avatar: string | null = null) =>
  buildCardBadge({ ...badge, ...changes }, avatar, metrics);

describe("buildSmallBadge", () => {
  it("is as tall as other badges and speaks the owner's language", () => {
    expect(buildSmallBadge("pt-BR", metrics)).toContain('height="20"');
    expect(buildSmallBadge("pt-BR", metrics)).toContain(">deixe um recado<");
    expect(buildSmallBadge("en", metrics)).toContain(">leave me a scrap<");
  });
});

describe("buildCardBadge", () => {
  it("says who it is, their mood and where to write", () => {
    const svg = card({}, "data:image/png;base64,AAAA");

    expect(svg).toContain(">Teles<");
    expect(svg).toContain(">Humor: No embalo<");
    expect(svg).toContain(">Deixe um recado em gitkut.com/teles<");
    expect(svg).toContain('href="data:image/png;base64,AAAA"');
  });

  it("leaves out an empty mood", () => {
    expect(card({ mood: "  " })).not.toContain("Humor");
  });

  it("never lets a text become markup or invalid XML", () => {
    const svg = card({ name: '<script>"&', mood: "a\u0000b\u001bc\ud800d" });

    expect(svg).toContain("&lt;script&gt;&quot;&amp;");
    expect(svg).not.toContain("<script");
    expect(svg).toContain(">Humor: a b c d<");
  });

  it("keeps emoji and other alphabets, without forcing a guessed width", () => {
    const svg = card({ name: "山田太郎", mood: "Café ☕🎉" });

    expect(svg).toMatch(/<text [^>]*fill="#111c2c">山田太郎</);
    expect(svg).toContain("Café ☕🎉<");
  });

  it("shortens what does not fit", () => {
    const svg = card({ name: "W".repeat(60), slug: "w".repeat(39) });

    expect(svg).toMatch(/>W+…</);
    expect(svg).not.toContain(">Deixe um recado em");
  });
});

describe("buildScrapsBadge", () => {
  const scrap = (message: string, name = "Mona") => ({
    message,
    name,
    username: name.toLowerCase(),
    avatarUrl: null,
  });
  const draw = (...messages: string[]) =>
    buildScrapsBadge(
      { slug: "teles", locale: "pt-BR", scraps: messages.map((text) => scrap(text)) },
      [],
      metrics,
    );
  const lines = (svg: string) =>
    [...svg.matchAll(/<text [^>]*>([^<]*)</g)].map((match) => match[1]);

  it("invites when there is nothing to show", () => {
    expect(draw()).toContain(">Nenhum recado por aqui ainda. Deixe o primeiro!<");
  });

  it("shows one scrap as a quote and more as bubbles", () => {
    expect(lines(draw("Oi!"))).toContain("“Oi!”");
    expect(lines(draw("Oi!", "Tchau!"))).toEqual(
      expect.arrayContaining(["Oi!", "Tchau!", "Mona", "@mona"]),
    );
  });

  it("keeps every line inside the card, however long the text", () => {
    for (const text of ["palavra ".repeat(80), "W".repeat(500), "漢".repeat(500)]) {
      for (const svg of [draw(text), draw(text, text, text)]) {
        const height = Number(/height="(\d+)"/.exec(svg)?.[1]);

        expect(height).toBeLessThan(420);
        expect(svg).toContain("…<");

        for (const [, x, width] of svg.matchAll(
          /<text x="([\d.]+)"[^>]*textLength="([\d.]+)"/g,
        )) {
          expect(Number(x) + Number(width)).toBeLessThanOrEqual(440 - 15);
        }
      }
    }
  });

  it("never lets a scrap become markup", () => {
    const svg = draw('</text><script>alert("1")</script>', "a\nb");

    expect(svg).not.toContain("<script");
    expect(svg).toContain(">a b<");
  });
});
