import { describe, expect, it } from "vitest";
import { getPublicProfileSlugFromPath, profileSlugFromQuery } from "./profileRoutes";

describe("getPublicProfileSlugFromPath", () => {
  it("extracts a normalized slug from single-segment profile paths", () => {
    expect(getPublicProfileSlugFromPath("/teles")).toBe("teles");
    expect(getPublicProfileSlugFromPath("/Teles Dev/")).toBe("teles-dev");
  });

  it("rejects product routes and nested paths", () => {
    expect(getPublicProfileSlugFromPath("/api")).toBeNull();
    expect(getPublicProfileSlugFromPath("/settings")).toBeNull();
    expect(getPublicProfileSlugFromPath("/teles/repos")).toBeNull();
    expect(getPublicProfileSlugFromPath("/")).toBeNull();
  });
});

describe("profileSlugFromQuery", () => {
  it("keeps a slug as the API writes it", () => {
    expect(profileSlugFromQuery("teles")).toBe("teles");
    expect(profileSlugFromQuery("ada-lovelace")).toBe("ada-lovelace");
  });

  it("cleans what someone typed in the address", () => {
    expect(profileSlugFromQuery("Teles")).toBe("teles");
    expect(profileSlugFromQuery("teles and everybody at ACME")).toBe(
      "teles-and-everybody-at-acme",
    );
    expect(profileSlugFromQuery("<i>teles")).toBe("i-teles");
  });

  it.each([
    ["nothing", undefined],
    ["null", null],
    ["an empty value", ""],
    ["only symbols", "!!! ???"],
    ["a value given twice", ["teles", "ada"]],
    ["a path", "teles/friends"],
    ["markup", "<b>teles</b>"],
    ["a reserved route", "dashboard"],
  ])("is empty for %s", (_case, value) => {
    expect(profileSlugFromQuery(value)).toBe("");
  });
});
