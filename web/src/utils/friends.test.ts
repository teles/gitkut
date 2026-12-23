import { describe, expect, it } from "vitest";
import {
  canWriteOnScrapbook,
  friendsPath,
  friendshipErrorKey,
  listNames,
  myFriendsPath,
} from "./friends";

const words = { and: "and", more: (count: number) => `${count} more` };

describe("friendsPath", () => {
  it("leaves the first page out of the address", () => {
    expect(friendsPath("teles")).toBe("/teles/friends");
    expect(friendsPath("teles", 1)).toBe("/teles/friends");
    expect(friendsPath("teles", 3)).toBe("/teles/friends?page=3");
  });

  it("has a page of one's own", () => {
    expect(myFriendsPath()).toBe("/friends");
    expect(myFriendsPath("teles", 2)).toBe("/friends?page=2");
  });
});

describe("canWriteOnScrapbook", () => {
  it.each([
    ["anyone", "none", true],
    ["anyone", null, true],
    [undefined, "none", true],
    ["anyone", "blocked", false],
    ["friends", "friends", true],
    ["friends", "self", true],
    ["friends", "none", false],
    ["friends", "sent", false],
    ["friends", "received", false],
    ["friends", null, false],
  ] as const)("%s with %s: %s", (whoCanWrite, relation, expected) => {
    expect(canWriteOnScrapbook(whoCanWrite, relation)).toBe(expected);
  });
});

describe("friendshipErrorKey", () => {
  it.each([
    [{ status: 401 }, "friendship.error.signedOut"],
    [{ status: 429 }, "friendship.error.rateLimited"],
    [{ status: 400, code: "rate_limited" }, "friendship.error.rateLimited"],
    [{ status: 500 }, "friendship.error.generic"],
    [new Error("offline"), "friendship.error.generic"],
    [null, "friendship.error.generic"],
  ])("explains %j", (cause, key) => {
    expect(friendshipErrorKey(cause)).toBe(key);
  });
});

describe("listNames", () => {
  it.each([
    [[], 0, ""],
    [["Ada"], 1, "Ada"],
    [["Ada", "Bruno"], 2, "Ada and Bruno"],
    [["Ada", "Bruno", "Carla"], 3, "Ada, Bruno and 1 more"],
    [["Ada"], 4, "Ada and 3 more"],
  ])("names %j out of %i", (names, total, expected) => {
    expect(listNames(names, total, words)).toBe(expected);
  });
});
