import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { reactive } from "vue";
import { gitkutFriendshipFixture } from "../mocks/fixtures/friends";
import { server } from "../mocks/server";
import { getFriendship } from "../services/gitkutApi";
import {
  byUsername,
  canWriteOnScrapbook,
  friendsPath,
  friendshipErrorKey,
  listNames,
  lookUpFriendship,
  mayWriteIsUnknown,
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

describe("byUsername", () => {
  it.each(["constructor", "toString", "valueOf", "hasOwnProperty", "__proto__"])(
    "knows nothing about @%s before it is told",
    (username) => {
      const busy = reactive(byUsername<boolean>());
      const outcome = reactive(byUsername<string>());

      expect(busy.get(username)).toBeUndefined();
      expect(outcome.get(username)).toBeUndefined();

      busy.set(username, true);
      outcome.set(username, "friends");

      expect(busy.get(username)).toBe(true);
      expect(outcome.get(username)).toBe("friends");
      expect(busy.get("teles")).toBeUndefined();
    },
  );

  it("is not an object, which answers for names nobody put there", () => {
    const plain = reactive<Record<string, boolean>>({});
    const bare = reactive<Record<string, boolean>>(Object.create(null));

    expect(plain.constructor).toBeDefined();
    expect(bare.hasOwnProperty).toBeDefined();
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

describe("lookUpFriendship", () => {
  const ask = () => getFriendship("teles", { apiUrl: "https://api.test" });

  it("gives the friendship when the API answers", async () => {
    expect(await lookUpFriendship(ask)).toEqual({
      friendship: { ...gitkutFriendshipFixture, compliments: null },
      failed: false,
    });
  });

  it.each([
    ["answers with an error", () => HttpResponse.json({ error: "x" }, { status: 500 })],
    ["has forgotten the session", () => HttpResponse.json({}, { status: 401 })],
    ["answers something else", () => HttpResponse.json({ relation: "married" })],
    ["cannot be reached", () => HttpResponse.error()],
  ])("says it failed when the API %s", async (_case, answer) => {
    server.use(http.get("https://api.test/api/profiles/teles/friendship", answer));

    expect(await lookUpFriendship(ask)).toEqual({ friendship: null, failed: true });
  });

  it("does not ask, and does not fail, when there is nobody to ask about", async () => {
    expect(await lookUpFriendship(null)).toEqual({ friendship: null, failed: false });
  });
});

describe("mayWriteIsUnknown", () => {
  it.each([
    ["friends", true, true],
    ["friends", false, false],
    ["anyone", true, false],
    ["anyone", false, false],
    [undefined, true, false],
  ] as const)("%s, lookup failed %s: %s", (whoCanWrite, failed, expected) => {
    expect(mayWriteIsUnknown(whoCanWrite, failed)).toBe(expected);
  });

  it("is what keeps a failed lookup from reading as friends only", () => {
    // The relation is null both for a stranger and when nobody could tell.
    expect(canWriteOnScrapbook("friends", null)).toBe(false);
    expect(mayWriteIsUnknown("friends", true)).toBe(true);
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
