import { translate } from "../../../src/i18n";
import { buildBlogFeed } from "../../../src/utils/blog";

export default defineEventHandler(async (event) => {
  const locale = blogLocale(event);

  setResponseHeader(event, "Content-Type", "application/rss+xml; charset=utf-8");
  setResponseHeader(event, "Cache-Control", "public, max-age=600");

  return buildBlogFeed(await blogEntries(locale), {
    locale,
    title: translate(locale, "blog.title"),
    description: translate(locale, "blog.lead"),
  });
});
