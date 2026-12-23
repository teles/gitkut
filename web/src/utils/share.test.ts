import { describe, expect, it } from "vitest";
import { gitkutProfileFixture } from "../mocks/fixtures/profile";
import { gitkutUserFixture } from "../mocks/fixtures/user";
import { badgeMarkdown, profileShareMeta } from "./share";

const shared = {
  profile: gitkutProfileFixture,
  user: { ...gitkutUserFixture, bio: null as string | null },
  repos: [],
  featuredRepos: [],
  repoStats: null,
};

describe("profileShareMeta", () => {
  it("speaks the owner's language and points at a versioned image", () => {
    const meta = profileShareMeta(
      { ...shared, profile: { ...shared.profile, locale: "pt-BR" } },
      "https://api.test",
    );

    expect(meta.title).toBe("Teles (@teles) | Gitkut");
    expect(meta.description).toContain("recado");
    expect(meta.ogLocale).toBe("pt_BR");
    expect(meta.image).toBe(
      `https://api.test/api/profiles/teles/card.png?v=${Date.parse(shared.profile.updatedAt)}`,
    );
  });

  it("falls back to English and prefers the bio, on one short line", () => {
    expect(profileShareMeta(shared, "").description).toContain("scrap");

    const { description } = profileShareMeta(
      { ...shared, user: { ...shared.user, bio: `Oi\n${"a".repeat(300)}` } },
      "",
    );

    expect(description.startsWith("Oi aaa")).toBe(true);
    expect([...description]).toHaveLength(160);
  });
});

describe("badgeMarkdown", () => {
  it("links the image to the page on the public site, in one language", () => {
    expect(badgeMarkdown("https://api.test", "teles", "badge.svg", "pt-BR")).toBe(
      "[![Deixe um recado para mim no Gitkut](https://api.test/api/profiles/teles/badge.svg?lang=pt-BR)](https://gitkut.com/teles)",
    );
  });
});
