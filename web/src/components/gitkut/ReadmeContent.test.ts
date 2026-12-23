import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import type { ReadmeNode } from "../../types/gitkut";
import ReadmeContent from "./ReadmeContent";

const draw = (...nodes: ReadmeNode[]) =>
  renderToString(createSSRApp(ReadmeContent, { nodes }));

describe("ReadmeContent", () => {
  it("draws the elements it knows", async () => {
    const html = await draw({
      tag: "p",
      children: ["a ", { tag: "em", children: ["b"] }],
    });

    expect(html).toMatch(/<p [^>]*>.*a .*<em [^>]*>.*b.*<\/em>.*<\/p>/);
  });

  // The API never sends any of this. If it ever did, it would still be harmless.
  it("does not trust what it is given", async () => {
    const html = await draw(
      "<img src=x onerror=alert(1)>",
      { tag: "script", children: ["alert(2)"] },
      { tag: "constructor", children: ["c"] },
      { tag: "p", attrs: { onclick: "x()", style: "x" }, children: ["d"] },
      { tag: "a", attrs: { href: "javascript:alert(3)" }, children: ["e"] },
      { tag: "img", attrs: { src: "https://evil.test/a.githubusercontent.com/" } },
    );

    expect(html).not.toMatch(/<(script|img|a|constructor)\b/);
    expect(html).not.toMatch(/onclick|style=|javascript:/);
    expect(html).toContain("&lt;img");
  });
});
