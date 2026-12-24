import type { H3Event } from "h3";
import { marked } from "marked";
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

/** Only for the posts of this repository: their HTML is trusted as it is. */
export function renderBlogBody(body: string): string {
  return marked.parse(body, { async: false });
}
