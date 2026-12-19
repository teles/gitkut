import { describe, expect, it } from "vitest";
import { fortuneCount, pickFortune } from "./fortunes";
import { DEFAULT_LOCALE, isLocale, LOCALES, pickLocale, translate } from "./index";
import { en, messages, ptBR, type MessageKey } from "./messages";

const keys = Object.keys(en) as MessageKey[];

// Sample values for every parameter a message can take.
const params = {
  count: 3,
  name: "Teles",
  username: "teles",
  project: "gitkut",
  year: "2011",
  label: "Technical",
  value: 2,
  max: 500,
  page: 2,
  pages: 5,
  from: 11,
  to: 20,
  total: 42,
  slug: "teles",
  date: "Dec 18, 2026",
  names: "Ada and Bruno",
};

function render(locale: "en" | "pt-BR", key: MessageKey): string {
  const message = messages[locale][key] as string | ((value: typeof params) => string);

  return typeof message === "function" ? message(params) : message;
}

describe("messages", () => {
  it("has the same keys in both languages", () => {
    expect(Object.keys(ptBR).sort()).toEqual(Object.keys(en).sort());
  });

  it.each(keys)(
    "%s is text in one language and a function in the other, never",
    (key) => {
      expect(typeof ptBR[key]).toBe(typeof en[key]);
    },
  );

  it.each(keys)("%s renders to non-empty text in both languages", (key) => {
    for (const locale of LOCALES) {
      const text = render(locale, key);

      expect(text.trim()).not.toBe("");
      expect(text).not.toContain("undefined");
      expect(text).not.toContain("[object");
    }
  });

  it("is actually translated", () => {
    const same = keys.filter((key) => render("en", key) === render("pt-BR", key));

    // Proper names and symbols are the same in both languages.
    expect(same.sort()).toEqual(
      [
        "devVibes.title",
        "mood.eyebrow",
        "octoRing.title",
        "repos.fork",
        "scraps.counter",
      ].sort(),
    );
  });

  it("uses the singular for one new scrap", () => {
    expect(translate("en", "nav.newScraps", { count: 1 })).toBe("1 new scrap");
    expect(translate("en", "nav.newScraps", { count: 4 })).toBe("4 new scraps");
    expect(translate("pt-BR", "nav.newScraps", { count: 1 })).toBe("1 recado novo");
    expect(translate("pt-BR", "nav.newScraps", { count: 4 })).toBe("4 recados novos");
    expect(translate("en", "nav.friendRequests", { count: 1 })).toBe(
      "1 friend request",
    );
    expect(translate("pt-BR", "nav.friendRequests", { count: 2 })).toBe(
      "2 pedidos de amizade",
    );
    expect(translate("pt-BR", "friends.inCommon", { count: 1, names: "Ada" })).toBe(
      "1 amigo em comum: Ada",
    );
  });

  it("fills in the values a message takes", () => {
    expect(translate("pt-BR", "scrapbook.title", { name: "Teles" })).toBe(
      "Recados de Teles",
    );
    expect(translate("en", "pagination.showing", { from: 11, to: 20, total: 42 })).toBe(
      "showing 11-20 of 42",
    );
  });
});

describe("pickLocale", () => {
  it("prefers the language the visitor picked before", () => {
    expect(pickLocale({ saved: "pt-BR", acceptLanguage: "en-US,en;q=0.9" })).toBe(
      "pt-BR",
    );
    expect(pickLocale({ saved: "en", acceptLanguage: "pt-BR" })).toBe("en");
  });

  it("ignores a saved value that is not a language Gitkut speaks", () => {
    expect(pickLocale({ saved: "fr", acceptLanguage: "pt-BR" })).toBe("pt-BR");
    expect(pickLocale({ saved: "<script>", acceptLanguage: "" })).toBe(DEFAULT_LOCALE);
  });

  it.each([
    ["pt-BR,pt;q=0.9,en-US;q=0.8", "pt-BR"],
    ["pt-PT", "pt-BR"],
    ["pt", "pt-BR"],
    ["en-GB,en;q=0.9", "en"],
    ["en-US,pt-BR;q=0.9", "en"],
    ["fr-FR,pt;q=0.8,en;q=0.5", "pt-BR"],
    ["en;q=0.2,pt;q=0.9", "pt-BR"],
    ["fr-FR,de;q=0.8", "en"],
    ["pt;q=0,en;q=0.5", "en"],
    ["*", "en"],
    ["", "en"],
  ])("reads %j as %s", (acceptLanguage, expected) => {
    expect(pickLocale({ acceptLanguage })).toBe(expected);
  });

  it("falls back to English when nothing is known", () => {
    expect(pickLocale({})).toBe("en");
    expect(pickLocale({ saved: null, acceptLanguage: null })).toBe("en");
  });
});

describe("isLocale", () => {
  it("accepts only the languages Gitkut speaks", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("pt-BR")).toBe(true);
    expect(isLocale("pt")).toBe(false);
    expect(isLocale("")).toBe(false);
    expect(isLocale(null)).toBe(false);
    expect(isLocale("toString")).toBe(false);
  });
});

describe("pickFortune", () => {
  it("has the same number of fortunes in both languages", () => {
    expect(fortuneCount("pt-BR")).toBe(fortuneCount("en"));
    expect(fortuneCount("en")).toBeGreaterThan(10);
  });

  it("gives one person the same fortune all day", () => {
    expect(pickFortune("en", "teles", "2026-12-18")).toBe(
      pickFortune("en", "teles", "2026-12-18"),
    );
    expect(pickFortune("en", "Teles", "2026-12-18")).toBe(
      pickFortune("en", "teles", "2026-12-18"),
    );
  });

  it("always returns one of the fortunes", () => {
    for (let day = 1; day <= 28; day += 1) {
      const date = `2026-02-${String(day).padStart(2, "0")}`;

      expect(pickFortune("pt-BR", "octocat", date)).not.toBe("");
      expect(pickFortune("en", "", date)).not.toBe("");
    }
  });

  it("changes from day to day and from person to person", () => {
    const days = Array.from({ length: 30 }, (_, index) =>
      pickFortune("en", "teles", `2026-11-${String(index + 1).padStart(2, "0")}`),
    );
    const people = ["teles", "octocat", "hubot", "mona", "defunkt", "mojombo"].map(
      (username) => pickFortune("en", username, "2026-12-18"),
    );

    expect(new Set(days).size).toBeGreaterThan(5);
    expect(new Set(people).size).toBeGreaterThan(1);
  });
});
