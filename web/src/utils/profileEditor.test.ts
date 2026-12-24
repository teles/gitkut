import { describe, expect, it } from "vitest";
import { gitkutEditableProfileFixture } from "../mocks/fixtures/profile";
import {
  draftsDiffer,
  firstDraft,
  isDraftValid,
  moveItem,
  profileErrorKey,
  searchRepos,
} from "./profileEditor";

const draft = {
  displayName: "Teles",
  bio: "",
  mood: "Hacking",
  currentlyHackingOn: "",
  featuredRepoIds: [1, 2],
  links: ["https://dev.to/teles"],
};

describe("firstDraft", () => {
  const profile = { ...gitkutEditableProfileFixture };

  it("leaves the mood blank when nobody chose it", () => {
    expect(firstDraft({ ...profile, mood: "Hacking" }).mood).toBe("");
  });

  it("keeps a mood the person wrote", () => {
    expect(firstDraft({ ...profile, mood: "Zen" }).mood).toBe("Zen");
  });
});

describe("isDraftValid", () => {
  it("accepts empty texts and counts an emoji as one character", () => {
    expect(isDraftValid(draft)).toBe(true);
    expect(isDraftValid({ ...draft, mood: "🎉".repeat(40) })).toBe(true);
  });

  it("refuses what the API would refuse", () => {
    expect(isDraftValid({ ...draft, mood: "a".repeat(41) })).toBe(false);
    expect(isDraftValid({ ...draft, bio: "a".repeat(501) })).toBe(false);
    expect(isDraftValid({ ...draft, featuredRepoIds: [1, 2, 3, 4, 5, 6, 7] })).toBe(
      false,
    );
  });
});

describe("draftsDiffer", () => {
  it("notices text and the order of the repositories", () => {
    expect(draftsDiffer(draft, { ...draft, links: [] })).toBe(true);
    expect(draftsDiffer(draft, { ...draft, featuredRepoIds: [1, 2] })).toBe(false);
    expect(draftsDiffer(draft, { ...draft, bio: "Oi" })).toBe(true);
    expect(draftsDiffer(draft, { ...draft, featuredRepoIds: [2, 1] })).toBe(true);
  });
});

describe("moveItem", () => {
  it("moves one place and stops at the ends", () => {
    expect(moveItem([1, 2, 3], 2, -1)).toEqual([1, 3, 2]);
    expect(moveItem([1, 2, 3], 0, 1)).toEqual([2, 1, 3]);
    expect(moveItem([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
    expect(moveItem([1, 2, 3], 2, 1)).toEqual([1, 2, 3]);
  });
});

describe("searchRepos", () => {
  const repos = [
    { id: 1, name: "gitkut", description: "Rede social" },
    { id: 2, name: "awesome-seo", description: null },
  ];

  it("looks in names and descriptions, leaving out the chosen ones", () => {
    expect(searchRepos(repos, " SEO ", [])).toEqual([repos[1]]);
    expect(searchRepos(repos, "social", [])).toEqual([repos[0]]);
    expect(searchRepos(repos, "", [1])).toEqual([repos[1]]);
  });
});

describe("profileErrorKey", () => {
  it("explains the failures the person can act on", () => {
    expect(profileErrorKey({ status: 401 })).toBe("editProfile.error.signedOut");
    expect(profileErrorKey({ status: 503, code: "github_unavailable" })).toBe(
      "editProfile.error.github",
    );
    expect(profileErrorKey(new Error("offline"))).toBe("editProfile.error.generic");
  });
});
