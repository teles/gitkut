import { DEFAULT_LOCALE, isLocale, LOCALES, type Locale } from "../i18n";
import { SITE_URL } from "./share";

export const BLOG_PATH = "/blog";
export const BLOG_SUBJECTS = ["news", "notices", "backstage"] as const;

/** Everything here is written by whoever makes Gitkut. */
export const BLOG_AUTHOR = {
  name: "Teles",
  slug: "teles",
  avatarUrl: "https://avatars.githubusercontent.com/u/762639?v=4",
};

export type BlogSubject = (typeof BLOG_SUBJECTS)[number];

/** A post without its text, as lists show it. */
export type BlogPostSummary = {
  slug: string;
  /** The day it was published: 2026-12-23. */
  date: string;
  subject: BlogSubject;
  title: string;
  summary: string;
  /** A small picture that opens the post, with what it shows in words. */
  cover: { src: string; alt: string } | null;
  /** What apps show with a shared link, 1200 by 630. Null uses the one of the site. */
  image: string | null;
  /** Only the dev server shows drafts. */
  draft: boolean;
};

/** One language of a post, with the text still in Markdown. */
export type BlogEntry = BlogPostSummary & { locale: Locale; body: string };

export type BlogPost = BlogPostSummary & {
  html: string;
  /** The ones published just before and just after it. */
  older: BlogPostSummary | null;
  newer: BlogPostSummary | null;
};

export function isBlogSubject(value: unknown): value is BlogSubject {
  return (BLOG_SUBJECTS as readonly unknown[]).includes(value);
}

/**
 * Reads one file of content/blog: <date>-<slug>/<language>.md, with its details
 * between two lines of dashes at the top. Throws when something is missing, so
 * a mistake shows in the tests and not on the site.
 */
export function parseBlogEntry(path: string, source: string): BlogEntry {
  const place = /^(\d{4}-\d{2}-\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)\/([^/]+)\.md$/.exec(
    path,
  );
  const parts = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(source);
  const fail = (problem: string): never => {
    throw new Error(`Blog post ${path}: ${problem}`);
  };

  if (!place) {
    return fail("the path is not <date>-<slug>/<language>.md");
  }

  if (!parts) {
    return fail("the details at the top are missing");
  }

  const [, date = "", slug = "", locale] = place;
  const [, head = "", body = ""] = parts;
  const details = new Map(
    head
      .split(/\r?\n/)
      .filter((line) => line.trim())
      .map((line) => {
        const colon = line.indexOf(":");

        return colon > 0
          ? ([line.slice(0, colon).trim(), unquote(line.slice(colon + 1))] as const)
          : fail(`"${line}" is not "name: value"`);
      }),
  );
  const required = (name: string) => details.get(name) || fail(`no ${name}`);
  const subject = required("subject");
  const cover = details.get("cover");

  if (Number.isNaN(Date.parse(date))) {
    return fail("the date does not exist");
  }

  if (!isLocale(locale)) {
    return fail(`the language is not one of ${LOCALES.join(", ")}`);
  }

  if (!isBlogSubject(subject)) {
    return fail(`the subject is not one of ${BLOG_SUBJECTS.join(", ")}`);
  }

  return {
    slug,
    date,
    locale,
    subject,
    title: required("title"),
    summary: required("summary"),
    cover: cover ? { src: cover, alt: required("coverAlt") } : null,
    image: details.get("image") || null,
    draft: details.get("draft") === "true",
    body: body.trim(),
  };
}

// GitHub reads the details as YAML, where a text with a colon needs quotes.
function unquote(value: string): string {
  const text = value.trim();

  return /^".*"$/.test(text) ? text.slice(1, -1) : text;
}

/** The posts of one language, the newest first. */
export function listBlogEntries(
  entries: BlogEntry[],
  locale: Locale,
  options: { drafts: boolean },
): BlogEntry[] {
  return entries
    .filter((entry) => entry.locale === locale && (options.drafts || !entry.draft))
    .sort(
      (left, right) =>
        right.date.localeCompare(left.date) || left.slug.localeCompare(right.slug),
    );
}

export function toBlogSummary(entry: BlogEntry): BlogPostSummary {
  const { slug, date, subject, title, summary, cover, image, draft } = entry;

  return { slug, date, subject, title, summary, cover, image, draft };
}

/**
 * The address of a post. With a language, whoever opens it reads that one, and
 * apps show the link in it too: they do not say which they prefer.
 */
export function blogPostPath(slug: string, locale?: Locale): string {
  return `${BLOG_PATH}/${slug}${locale ? `?lang=${locale}` : ""}`;
}

export function blogPath(locale: Locale): string {
  return `${BLOG_PATH}?lang=${locale}`;
}

export function blogSubjectPath(subject: BlogSubject, locale: Locale): string {
  return `${blogPath(locale)}&subject=${subject}`;
}

/**
 * The address search engines keep for a page of the blog, and the ones of its
 * other languages. Without them the languages look like copies of each other.
 */
export function blogSearchLinks(path: (locale: Locale) => string, locale: Locale) {
  const url = (language: Locale) => `${SITE_URL}${path(language)}`;

  return [
    { rel: "canonical" as const, href: url(locale) },
    ...LOCALES.map((language) => ({
      rel: "alternate" as const,
      hreflang: language,
      href: url(language),
    })),
    { rel: "alternate" as const, hreflang: "x-default", href: url(DEFAULT_LOCALE) },
  ];
}

/** What a post is, for search engines, as JSON-LD that is safe inside a page. */
export function blogPostingJson(
  post: BlogPostSummary,
  options: { locale: Locale; image: string; author: { name: string; url: string } },
): string {
  const url = `${SITE_URL}${blogPostPath(post.slug, options.locale)}`;

  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.summary,
    datePublished: post.date,
    inLanguage: options.locale,
    url,
    mainEntityOfPage: url,
    image: options.image,
    author: { "@type": "Person", ...options.author },
    publisher: { "@type": "Organization", name: "Gitkut", url: SITE_URL },
  }).replaceAll("<", "\\u003c");
}

/** The pages worth finding, with every published post in each language. */
export function buildSitemap(entries: BlogEntry[]): string {
  const urls = [
    `${SITE_URL}/`,
    `${SITE_URL}/privacy`,
    ...LOCALES.map((locale) => `${SITE_URL}${blogPath(locale)}`),
  ].map((url) => `  <url><loc>${escapeXml(url)}</loc></url>\n`);
  const posts = entries.map(
    ({ slug, locale, date }) =>
      `  <url><loc>${escapeXml(`${SITE_URL}${blogPostPath(slug, locale)}`)}</loc><lastmod>${date}</lastmod></url>\n`,
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...urls, ...posts].join("")}</urlset>
`;
}

export function blogFeedPath(locale: Locale): string {
  return `${BLOG_PATH}/rss.xml?lang=${locale}`;
}

export function buildBlogFeed(
  posts: BlogPostSummary[],
  channel: { locale: Locale; title: string; description: string },
): string {
  const items = posts.map((post) => {
    const url = escapeXml(`${SITE_URL}${blogPostPath(post.slug, channel.locale)}`);

    return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${url}</link>
      <guid>${url}</guid>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <description>${escapeXml(post.summary)}</description>
    </item>
`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(channel.title)}</title>
    <link>${SITE_URL}${BLOG_PATH}?lang=${channel.locale}</link>
    <atom:link href="${SITE_URL}${blogFeedPath(channel.locale)}" rel="self" type="application/rss+xml"/>
    <description>${escapeXml(channel.description)}</description>
    <language>${channel.locale}</language>
${items.join("")}  </channel>
</rss>
`;
}

function escapeXml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
