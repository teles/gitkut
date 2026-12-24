import type { H3Event } from "h3";
import { Marked } from "marked";
import { isLocale, DEFAULT_LOCALE, type Locale } from "../../src/i18n";
import { listBlogEntries, parseBlogEntry, type BlogEntry } from "../../src/utils/blog";

let published: Promise<BlogEntry[]> | null = null;

// The posts are files of this repository, bundled with the server. The dev
// server reads them again each time, so an edit shows on the next reload.
async function readEntries(): Promise<BlogEntry[]> {
  const files = useStorage("assets:blog");
  const keys = (await files.getKeys()).filter((key) => key.endsWith(".md"));

  return Promise.all(
    keys.map(async (key) =>
      parseBlogEntry(key.replaceAll(":", "/"), String(await files.getItem(key))),
    ),
  );
}

export async function blogEntries(locale: Locale): Promise<BlogEntry[]> {
  const entries = import.meta.dev ? readEntries() : (published ??= readEntries());

  return listBlogEntries(await entries, locale, { drafts: import.meta.dev });
}

export function blogLocale(event: H3Event): Locale {
  const { lang } = getQuery(event);

  return isLocale(lang) ? lang : DEFAULT_LOCALE;
}

// A picture says its size after a # (/images/a.svg#480x206), so the text around
// it does not jump when it loads.
const markdown = new Marked({
  renderer: {
    image({ href, text }) {
      const [src = "", size = ""] = href.split("#");
      const [, width, height] = /^(\d+)x(\d+)$/.exec(size) ?? [];
      const alt = text.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
      const dimensions = width ? ` width="${width}" height="${height}"` : "";

      return `<img src="${src}" alt="${alt}"${dimensions} loading="lazy">`;
    },
  },
});

/** Only for the posts of this repository: their HTML is trusted as it is. */
export function renderBlogBody(body: string): string {
  return markdown.parse(body, { async: false });
}
