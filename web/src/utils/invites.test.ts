import { describe, expect, it } from "vitest";
import { inviteErrorKey, readGitHubUsername } from "./invites";

describe("readGitHubUsername", () => {
  it.each(["ada", " @ada ", "github.com/ada", "https://www.github.com/ada/repo?x=1"])(
    "finds it in %s",
    (text) => {
      expect(readGitHubUsername(text)).toBe("ada");
    },
  );

  it.each(["", "@", "ada lovelace", "-ada", "a".repeat(40), "https://x.test/ada"])(
    "finds none in %s",
    (text) => {
      expect(readGitHubUsername(text)).toBeNull();
    },
  );
});

describe("inviteErrorKey", () => {
  it("explains what it knows and is vague about the rest", () => {
    expect(inviteErrorKey({ status: 401 })).toBe("invite.error.signedOut");
    expect(inviteErrorKey({ status: 404, code: "account_not_found" })).toBe(
      "invite.error.notFound",
    );
    expect(inviteErrorKey({ status: 502, code: "github_unavailable" })).toBe(
      "invite.error.generic",
    );
    expect(inviteErrorKey(null)).toBe("invite.error.generic");
  });
});
