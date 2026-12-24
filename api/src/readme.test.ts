import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RepoCacheStore } from "./publicRepos";
import { loadReadme, readmeFromHtml, type ReadmeNode } from "./readme";

const read = (html: string) => readmeFromHtml(html, "teles").nodes;

describe("readmeFromHtml", () => {
  it("keeps the text and its formatting, one level of titles down", () => {
    expect(
      read(
        '<article class="x"><h1 style="color:red" onclick="x()">Hi <em>you</em></h1><p align="center">A<br>B</p></article>',
      ),
    ).toEqual([
      { tag: "h3", children: ["Hi ", { tag: "em", children: ["you"] }] },
      {
        tag: "p",
        attrs: { align: "center" },
        children: ["A", { tag: "br" }, "B"],
      },
    ]);
  });

  it("drops what can run or load something, with what is inside", () => {
    expect(
      read(
        "<script>alert(1)</script><style>*{}</style><svg><a href='https://x.test'>x</a></svg><iframe src='https://x.test'></iframe><math><mi>x</mi></math><form><input name=a></form><p>ok</p>",
      ),
    ).toEqual([{ tag: "p", children: ["ok"] }]);
  });

  it("never lets an unknown tag through, whatever its name", () => {
    expect(read("<constructor>a</constructor><x-y onload=z>b</x-y>")).toEqual([
      "a",
      "b",
    ]);
  });

  it.each([
    ["https://x.test/a", "https://x.test/a"],
    ["mailto:me@x.test", "mailto:me@x.test"],
    ["docs/a.md", "https://github.com/teles/.gitkut/blob/HEAD/docs/a.md"],
    ["/teles/dot", "https://github.com/teles/dot"],
    ["//x.test/a", "https://x.test/a"],
    ["https://user:pass@x.test/", "https://x.test/"],
  ])("keeps the link %s", (href, expected) => {
    expect(read(`<a href="${href}">x</a>`)).toEqual([
      { tag: "a", attrs: { href: expected }, children: ["x"] },
    ]);
  });

  it.each([
    "javascript:alert(1)",
    " JaVaScRiPt:alert(1)",
    "java&#10;script:alert(1)",
    "data:text/html,x",
    "vbscript:x",
    "#title",
    "http://[",
  ])("keeps only the text of the link %s", (href) => {
    expect(read(`<a href="${href}">x</a>`)).toEqual(["x"]);
  });

  it("shows only images GitHub serves", () => {
    const image = (src: string) => read(`<img src="${src}" alt="cat" width="40">`);
    const kept = (src: string) => [
      { tag: "img", attrs: { src, alt: "cat", width: "40" } },
    ];

    expect(image("https://camo.githubusercontent.com/abc")).toEqual(
      kept("https://camo.githubusercontent.com/abc"),
    );
    expect(image("img/cat.png")).toEqual(
      kept("https://raw.githubusercontent.com/teles/.gitkut/HEAD/img/cat.png"),
    );
    expect(image("https://github.com/teles/x/raw/main/cat.png?raw=true")).toEqual(
      kept("https://raw.githubusercontent.com/teles/x/main/cat.png"),
    );

    for (const src of [
      "https://tracker.test/a.png",
      "http://camo.githubusercontent.com/a",
      "https://evilgithubusercontent.com/a.png",
      "https://x.githubusercontent.com.evil.test/a.png",
      "data:image/svg+xml,x",
    ]) {
      expect(image(src)).toEqual(["cat"]);
    }
  });

  it("writes task lists as text and skips the links beside titles", () => {
    expect(
      read(
        '<ul><li><input type="checkbox" checked> a</li></ul><h2>T</h2><a class="anchor" href="#t">#</a>',
      ),
    ).toEqual([
      { tag: "ul", children: [{ tag: "li", children: ["☑ ", " a"] }] },
      { tag: "h4", children: ["T"] },
    ]);
  });

  it("stops at a limit instead of growing without end", () => {
    const depth = (nodes: ReadmeNode[]): number =>
      Math.max(
        0,
        ...nodes.map((node) =>
          typeof node === "string" ? 1 : 1 + depth(node.children ?? []),
        ),
      );
    const deep = readmeFromHtml("<div>".repeat(5000), "teles");
    const long = readmeFromHtml("<p>x</p>".repeat(5000), "teles");

    expect(deep.truncated).toBe(true);
    expect(depth(deep.nodes)).toBeLessThan(40);
    expect(long.truncated).toBe(true);
    expect(long.nodes.length).toBeLessThan(1000);
    expect(readmeFromHtml("<p>x</p>", "teles").truncated).toBe(false);
  });
});

describe("loadReadme", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function memoryCache(): RepoCacheStore {
    const entries = new Map<string, Response>();

    return {
      match: async (key) => entries.get(key)?.clone(),
      put: async (key, response) => void entries.set(key, response),
    };
  }

  const load = (cache: RepoCacheStore, now: number) =>
    loadReadme({ username: "Teles", cacheOrigin: "https://api.test", cache, now });
  const MINUTE = 60_000;

  it("remembers that there is none, and survives GitHub failing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const cache = memoryCache();
    const github = vi.fn(async () => new Response(null, { status: 404 }));

    vi.stubGlobal("fetch", github);
    expect(await load(cache, 0)).toBeNull();
    expect(await load(cache, 9 * MINUTE)).toBeNull();
    expect(github).toHaveBeenCalledTimes(1);
    expect(github).toHaveBeenCalledWith(
      "https://api.github.com/repos/Teles/.gitkut/readme",
      expect.anything(),
    );

    github.mockResolvedValue(new Response("<p>Hi</p>"));
    const readme = await load(cache, 11 * MINUTE);

    expect(readme?.nodes).toEqual([{ tag: "p", children: ["Hi"] }]);

    github.mockResolvedValue(new Response(null, { status: 500 }));
    expect(await load(cache, 60 * MINUTE)).toEqual(readme);
    expect(await load(memoryCache(), 0)).toBeNull();
  });

  it("serves an old copy at once when it can renew it after the response", async () => {
    const cache = memoryCache();
    const tasks: Promise<unknown>[] = [];
    const visit = (now: number) =>
      loadReadme({
        username: "Teles",
        cacheOrigin: "https://api.test",
        cache,
        now,
        afterResponse: (task) => void tasks.push(task),
      });
    const github = vi.fn(async () => new Response("<p>Old</p>"));

    vi.stubGlobal("fetch", github);
    await visit(0);
    github.mockResolvedValue(new Response("<p>New</p>"));

    expect((await visit(11 * MINUTE))?.nodes).toEqual([
      { tag: "p", children: ["Old"] },
    ]);
    await Promise.all(tasks);
    expect((await visit(12 * MINUTE))?.nodes).toEqual([
      { tag: "p", children: ["New"] },
    ]);
    expect(github).toHaveBeenCalledTimes(2);
  });
});
