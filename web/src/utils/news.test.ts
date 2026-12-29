import { describe, expect, it } from "vitest";
import { gitkutNewsFixture } from "../mocks/fixtures/news";
import { newestFirst, newsErrorKey } from "./news";

describe("newestFirst", () => {
  it("puts what the reader told among the others, by date", () => {
    const [first, second] = gitkutNewsFixture.news;
    const mine = { ...first!, createdAt: "2026-12-27T12:00:00.000Z" };
    const list = newestFirst({ news: [first!, second!], mine, nextAt: null });

    expect(list.map((item) => item.mine)).toEqual([false, true, false]);
  });

  it("is empty when nobody told anything", () => {
    expect(newestFirst({ news: [], mine: null, nextAt: null })).toEqual([]);
  });
});

describe("newsErrorKey", () => {
  it("names the reasons the reader can do something about", () => {
    expect(newsErrorKey({ status: 401 })).toBe("news.error.signedOut");
    expect(newsErrorKey({ status: 429, code: "too_soon" })).toBe("news.error.tooSoon");
    expect(newsErrorKey({ status: 503, code: "github_unavailable" })).toBe(
      "news.error.github",
    );
    expect(newsErrorKey(new Error("?"))).toBe("news.error.generic");
  });
});
