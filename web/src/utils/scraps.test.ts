import { describe, expect, it } from "vitest";
import type { GitkutScrap } from "../types/gitkut";
import {
  canDeleteScrap,
  canPostScrap,
  canReplyToScrap,
  canShowOnReadme,
  canReportScrap,
  countCharacters,
  isNewScrap,
  lastPageInstead,
  pageFromQuery,
  SCRAP_MAX_LENGTH,
  scrapbookPath,
  scrapErrorKey,
  showingRange,
  totalPages,
} from "./scraps";

const scrap: GitkutScrap = {
  id: "scrap-1",
  authorName: "The Octocat",
  authorUsername: "octocat",
  authorAvatarUrl: null,
  authorSlug: "octocat",
  message: "Oi!",
  createdAt: "2026-12-18T12:00:00.000Z",
};

describe("countCharacters and canPostScrap", () => {
  it("counts an emoji as one character and ignores the ends", () => {
    expect(countCharacters("  oi  ")).toBe(2);
    expect(countCharacters("🎉🎉")).toBe(2);
  });

  it("refuses an empty message and one past the limit", () => {
    expect(canPostScrap("")).toBe(false);
    expect(canPostScrap("   \n ")).toBe(false);
    expect(canPostScrap("oi")).toBe(true);
    expect(canPostScrap("a".repeat(SCRAP_MAX_LENGTH))).toBe(true);
    expect(canPostScrap("a".repeat(SCRAP_MAX_LENGTH + 1))).toBe(false);
    expect(canPostScrap("🎉".repeat(SCRAP_MAX_LENGTH))).toBe(true);
  });
});

describe("canDeleteScrap", () => {
  it("lets the owner of the page and the author delete", () => {
    expect(canDeleteScrap(scrap, { username: "teles" }, "teles")).toBe(true);
    expect(canDeleteScrap(scrap, { username: "octocat" }, "teles")).toBe(true);
    expect(canDeleteScrap(scrap, { username: "Teles" }, "teles")).toBe(true);
  });

  it("does not let anyone else delete", () => {
    expect(canDeleteScrap(scrap, { username: "hubot" }, "teles")).toBe(false);
    expect(canDeleteScrap(scrap, null, "teles")).toBe(false);
    expect(
      canDeleteScrap(
        { ...scrap, authorUsername: null },
        { username: "hubot" },
        "teles",
      ),
    ).toBe(false);
  });
});

describe("canReplyToScrap", () => {
  it("lets a signed-in person reply to someone else who has a page", () => {
    expect(canReplyToScrap(scrap, { username: "teles" })).toBe(true);
  });

  it("offers no reply to your own scrap, when signed out, or without a page to write on", () => {
    expect(canReplyToScrap(scrap, { username: "octocat" })).toBe(false);
    expect(canReplyToScrap(scrap, null)).toBe(false);
    expect(canReplyToScrap({ ...scrap, authorSlug: null }, { username: "teles" })).toBe(
      false,
    );
  });
});

describe("isNewScrap", () => {
  it("marks what arrived after the owner last looked", () => {
    expect(isNewScrap(scrap, "2026-12-18T11:00:00.000Z", "teles")).toBe(true);
    expect(isNewScrap(scrap, "2026-12-18T12:00:00.000Z", "teles")).toBe(false);
    expect(isNewScrap(scrap, "2026-12-18T13:00:00.000Z", "teles")).toBe(false);
  });

  it("marks everything for an owner who never looked", () => {
    expect(isNewScrap(scrap, null, "teles")).toBe(true);
  });

  it("never marks what the owner wrote", () => {
    expect(isNewScrap({ ...scrap, authorUsername: "teles" }, null, "teles")).toBe(
      false,
    );
  });
});

describe("pages", () => {
  it("counts pages, with at least one", () => {
    expect(totalPages(0, 10)).toBe(1);
    expect(totalPages(10, 10)).toBe(1);
    expect(totalPages(11, 10)).toBe(2);
    expect(totalPages(5, 0)).toBe(5);
  });

  it("sends an address past the last page to the last one that exists", () => {
    expect(lastPageInstead(7, { total: 23, pageSize: 10 })).toBe(3);
    expect(lastPageInstead(4, { total: 30, pageSize: 10 })).toBe(3);
    expect(lastPageInstead(2, { total: 0, pageSize: 10 })).toBe(1);
  });

  it("leaves a page that exists, or a list that did not load, alone", () => {
    expect(lastPageInstead(3, { total: 23, pageSize: 10 })).toBeNull();
    expect(lastPageInstead(1, { total: 0, pageSize: 10 })).toBeNull();
    expect(lastPageInstead(9, null)).toBeNull();
    expect(lastPageInstead(9, undefined)).toBeNull();
  });

  it("says which scraps a page shows", () => {
    expect(showingRange(1, 10, 23)).toEqual({ from: 1, to: 10 });
    expect(showingRange(3, 10, 23)).toEqual({ from: 21, to: 23 });
    expect(showingRange(1, 10, 0)).toEqual({ from: 0, to: 0 });
    expect(showingRange(99, 10, 15)).toEqual({ from: 0, to: 0 });
  });

  it.each([
    ["2", 2],
    [["3", "4"], 3],
    ["0", 1],
    ["-1", 1],
    ["1.5", 1],
    ["abc", 1],
    ["1e3", 1],
    ["", 1],
    [undefined, 1],
    [null, 1],
    ["99999999", 1],
  ])("reads ?page=%j as %i", (value, expected) => {
    expect(pageFromQuery(value)).toBe(expected);
  });

  it("builds the address of a scrapbook page", () => {
    expect(scrapbookPath("teles")).toBe("/teles/scrapbook");
    expect(scrapbookPath("teles", 1)).toBe("/teles/scrapbook");
    expect(scrapbookPath("teles", 3)).toBe("/teles/scrapbook?page=3");
  });
});

describe("canReportScrap", () => {
  it("is for signed-in people, about what others wrote", () => {
    expect(canReportScrap(scrap, { username: "teles" })).toBe(true);
    expect(canReportScrap(scrap, { username: "OctoCat" })).toBe(false);
    expect(canReportScrap(scrap, null)).toBe(false);
    expect(
      canReportScrap({ ...scrap, authorUsername: null }, { username: "teles" }),
    ).toBe(true);
  });
});

describe("scrapErrorKey", () => {
  it("does not say that someone was blocked", () => {
    expect(scrapErrorKey({ status: 403, code: "not_allowed" })).toBe(
      "scraps.error.notAllowed",
    );
  });

  it("explains a session that ended", () => {
    expect(scrapErrorKey({ status: 401 })).toBe("scraps.error.signedOut");
  });

  it("explains the posting limit", () => {
    expect(scrapErrorKey({ status: 429 })).toBe("scraps.error.rateLimited");
    expect(scrapErrorKey({ status: 400, code: "rate_limited" })).toBe(
      "scraps.error.rateLimited",
    );
  });

  it("explains a scrapbook kept for friends", () => {
    expect(scrapErrorKey({ status: 403, code: "friends_only" })).toBe(
      "scraps.error.friendsOnly",
    );
  });

  it("falls back to a general message", () => {
    expect(scrapErrorKey({ status: 500 })).toBe("scraps.error.generic");
    expect(scrapErrorKey(new Error("network"))).toBe("scraps.error.generic");
    expect(scrapErrorKey(null)).toBe("scraps.error.generic");
    expect(scrapErrorKey("oops")).toBe("scraps.error.generic");
  });
});

describe("canShowOnReadme", () => {
  it("is for the owner of the page, about what others wrote", () => {
    expect(canShowOnReadme(scrap, { username: "Teles" }, "teles")).toBe(true);
    expect(canShowOnReadme(scrap, { username: "octocat" }, "teles")).toBe(false);
    expect(canShowOnReadme(scrap, null, "teles")).toBe(false);
    expect(canShowOnReadme(scrap, { username: "octocat" }, "octocat")).toBe(false);
  });
});
