import { describe, expect, it } from "vitest";
import { normalizeScrapMessage, SCRAP_MAX_LENGTH } from "./scraps";

describe("normalizeScrapMessage", () => {
  it("keeps ordinary text as it is", () => {
    expect(normalizeScrapMessage("Valeu pelo review, salvou meu PR!")).toBe(
      "Valeu pelo review, salvou meu PR!",
    );
  });

  it("trims the ends and the spaces left before a line break", () => {
    expect(normalizeScrapMessage("  hello   \n  world  ")).toBe("hello\n  world");
  });

  it("uses one kind of line break and allows at most one blank line", () => {
    expect(normalizeScrapMessage("a\r\nb\rc\n\n\n\n\nd")).toBe("a\nb\nc\n\nd");
  });

  it("turns tabs into spaces", () => {
    expect(normalizeScrapMessage("a\tb")).toBe("a b");
  });

  it("removes control characters", () => {
    expect(normalizeScrapMessage("a\u0000b\u0007c\u001Bd\u007Fe\u0085f")).toBe(
      "abcdef",
    );
  });

  it("removes the characters that reorder or hide text", () => {
    expect(normalizeScrapMessage("safe\u202Etxt.exe\u202C")).toBe("safetxt.exe");
    expect(normalizeScrapMessage("a\u200Bb\u2060c\u2066d\u2069e\uFEFFf")).toBe(
      "abcdef",
    );
  });

  it("keeps the joiners that emoji and some scripts need", () => {
    const family = "👨‍👩‍👧";
    const persian = "می‌خواهم";

    expect(normalizeScrapMessage(family)).toBe(family);
    expect(normalizeScrapMessage(persian)).toBe(persian);
  });

  it("keeps markup as plain text", () => {
    expect(normalizeScrapMessage("<script>alert(1)</script>")).toBe(
      "<script>alert(1)</script>",
    );
  });

  it("accepts a message at the limit and refuses one past it", () => {
    expect(normalizeScrapMessage("a".repeat(SCRAP_MAX_LENGTH))).toHaveLength(
      SCRAP_MAX_LENGTH,
    );
    expect(normalizeScrapMessage("a".repeat(SCRAP_MAX_LENGTH + 1))).toBeNull();
  });

  it("counts an emoji as one character", () => {
    expect(normalizeScrapMessage("🎉".repeat(SCRAP_MAX_LENGTH))).not.toBeNull();
    expect(normalizeScrapMessage("🎉".repeat(SCRAP_MAX_LENGTH + 1))).toBeNull();
  });

  it("measures the text after tidying it", () => {
    expect(normalizeScrapMessage(`  ${"a".repeat(SCRAP_MAX_LENGTH)}  `)).toHaveLength(
      SCRAP_MAX_LENGTH,
    );
  });

  it.each([
    ["an empty string", ""],
    ["only spaces and line breaks", "  \n\t \r\n "],
    ["only invisible characters", "\u200B\u2060\uFEFF"],
    ["a number", 42],
    ["null", null],
    ["undefined", undefined],
    ["an object", { message: "hi" }],
    ["a list", ["hi"]],
  ])("refuses %s", (_name, value) => {
    expect(normalizeScrapMessage(value)).toBeNull();
  });
});
