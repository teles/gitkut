import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { LOCALES } from "../i18n";
import {
  blogPostingJson,
  blogPostPath,
  blogSearchLinks,
  buildBlogFeed,
  buildSitemap,
  listBlogEntries,
  parseBlogEntry,
  toBlogSummary,
} from "./blog";

const head = '---\ntitle: "Olá: mundo"\nsummary: Um resumo\nsubject: news\n---\n';

describe("parseBlogEntry", () => {
  it("reads the path, the details and the text", () => {
    expect(
      parseBlogEntry("2026-12-23-oi-mundo/pt-BR.md", `${head}\nTexto\n\n---\n\nFim\n`),
    ).toEqual({
      slug: "oi-mundo",
      date: "2026-12-23",
      locale: "pt-BR",
      subject: "news",
      title: "Olá: mundo",
      summary: "Um resumo",
      cover: null,
      image: null,
      draft: false,
      body: "Texto\n\n---\n\nFim",
    });
  });

  it.each([
    ["a path without a date", "oi/en.md", head],
    ["a date that does not exist", "2026-13-40-oi/en.md", head],
    ["a language Gitkut does not speak", "2026-12-23-oi/fr.md", head],
    ["no details", "2026-12-23-oi/en.md", "Text"],
    ["no title", "2026-12-23-oi/en.md", head.replace("title", "name")],
    ["an unknown subject", "2026-12-23-oi/en.md", head.replace("news", "gossip")],
    [
      "a cover nobody described",
      "2026-12-23-oi/en.md",
      head.replace("subject", "cover: /a.png\nsubject"),
    ],
  ])("refuses %s", (_name, path, source) => {
    expect(() => parseBlogEntry(path, source)).toThrow("Blog post");
  });
});

describe("listBlogEntries", () => {
  const draft = head.replace("subject", "draft: true\nsubject");
  const entries = [
    parseBlogEntry("2026-12-01-old/en.md", head),
    parseBlogEntry("2026-12-20-new/en.md", head),
    parseBlogEntry("2026-12-20-new/pt-BR.md", head),
    parseBlogEntry("2026-12-22-draft/en.md", draft),
  ];
  const slugs = (drafts: boolean) =>
    listBlogEntries(entries, "en", { drafts }).map(({ slug }) => slug);

  it("puts the newest first and keeps drafts out", () => {
    expect(slugs(false)).toEqual(["new", "old"]);
    expect(slugs(true)).toEqual(["draft", "new", "old"]);
  });
});

describe("what search engines read", () => {
  const entry = parseBlogEntry(
    "2026-12-23-oi/pt-BR.md",
    head.replace("Olá: mundo", "</script>"),
  );

  it("points each language to itself and to the others", () => {
    const links = blogSearchLinks((locale) => blogPostPath("oi", locale), "pt-BR");
    const url = (locale: string) => `https://gitkut.com/blog/oi?lang=${locale}`;

    expect(links).toEqual([
      { rel: "canonical", href: url("pt-BR") },
      { rel: "alternate", hreflang: "en", href: url("en") },
      { rel: "alternate", hreflang: "pt-BR", href: url("pt-BR") },
      { rel: "alternate", hreflang: "x-default", href: url("en") },
    ]);
  });

  it("describes a post without letting its text close the script", () => {
    const json = blogPostingJson(entry, {
      locale: "pt-BR",
      image: "https://gitkut.com/og.png",
      author: { name: "Teles", url: "https://gitkut.com/teles" },
    });

    expect(json).not.toContain("</script>");
    expect(JSON.parse(json)).toMatchObject({
      "@type": "BlogPosting",
      headline: "</script>",
      datePublished: "2026-12-23",
      inLanguage: "pt-BR",
      author: { name: "Teles" },
    });
  });

  it("lists the site and the posts in the sitemap", () => {
    const sitemap = buildSitemap([entry]);

    expect(sitemap).toContain("<loc>https://gitkut.com/</loc>");
    expect(sitemap).toContain(
      "<loc>https://gitkut.com/blog/oi?lang=pt-BR</loc><lastmod>2026-12-23</lastmod>",
    );
  });
});

describe("buildBlogFeed", () => {
  it("escapes what people write and links to the language of the feed", () => {
    const entry = parseBlogEntry(
      "2026-12-23-oi/pt-BR.md",
      head.replace("Olá: mundo", "Eu & <você>"),
    );
    const feed = buildBlogFeed([toBlogSummary(entry)], {
      locale: "pt-BR",
      title: "Blog",
      description: "Novidades",
    });

    expect(feed).toContain("<title>Eu &amp; &lt;você&gt;</title>");
    expect(feed).toContain(`https://gitkut.com${blogPostPath("oi", "pt-BR")}`);
    expect(feed).toContain("<pubDate>Wed, 23 Dec 2026 00:00:00 GMT</pubDate>");
  });
});

describe("the posts in content/blog", () => {
  const folder = fileURLToPath(new URL("../../content/blog", import.meta.url));
  const posts = readdirSync(folder, { withFileTypes: true })
    .filter((item) => item.isDirectory())
    .map((item) => item.name);

  it.each(posts)("%s is complete in every language", (post) => {
    const entries = LOCALES.map((locale) =>
      parseBlogEntry(
        `${post}/${locale}.md`,
        readFileSync(`${folder}/${post}/${locale}.md`, "utf8"),
      ),
    );

    // The languages are the same post: published together, in the same subject.
    expect(new Set(entries.map(({ draft }) => draft)).size).toBe(1);
    expect(new Set(entries.map(({ subject }) => subject)).size).toBe(1);

    for (const { cover, image, body } of entries) {
      expect(body).not.toBe("");

      const images = [...body.matchAll(/!\[[^\]]*\]\((\/[^)\s#]+)/g)].map(
        ([, path]) => path,
      );

      for (const file of [cover?.src, image, ...images]) {
        if (file) {
          expect(existsSync(`${folder}/../../public${file}`), file).toBe(true);
        }
      }
    }
  });

  it("has one post for each address", () => {
    const slugs = posts.map((post) => post.slice("2026-12-23-".length));

    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
