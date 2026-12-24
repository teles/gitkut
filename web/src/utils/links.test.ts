import { describe, expect, it } from "vitest";
import { LINK_SITES } from "./linkSites";
import { describeLink, describeLinks, normalizeLink, shortAddress } from "./links";

describe("describeLink", () => {
  it.each([
    ["https://www.linkedin.com/in/telesdev/", "LinkedIn"],
    ["https://pt.stackoverflow.com/users/1/teles", "Stack Overflow"],
    ["dev.to/teles", "DEV"],
    ["https://bolha.us/@teles", "Mastodon"],
  ])("gives %s the icon of %s", (link, label) => {
    expect(describeLink(link)).toMatchObject({ label, icon: expect.any(String) });
  });

  it.each([
    ["http://www.teles.dev.br", "teles.dev.br"],
    // What looks like a known site but is not shows where it really leads.
    ["https://linkedin.com.example.org/in/teles", "linkedin.com.example.org"],
    ["https://notlinkedin.com", "notlinkedin.com"],
    ["https://teles.gitlab.io", "teles.gitlab.io"],
  ])("shows the address of %s, without an icon of its own", (link, label) => {
    expect(describeLink(link)).toMatchObject({ label, icon: null });
  });

  it("leaves out what is not a safe address", () => {
    expect(describeLinks(["javascript:alert(1)", "https://dev.to/teles"])).toHaveLength(
      1,
    );
    expect(normalizeLink("https://linkedin.com@evil.example/")).toBeNull();
  });
});

it("knows each site once", () => {
  const hosts = LINK_SITES.flatMap((site) => site.hosts);

  expect(new Set(hosts).size).toBe(hosts.length);
});

it("shortens an address", () => {
  expect(shortAddress("https://www.npmjs.com/~teles/")).toBe("npmjs.com/~teles");
});
