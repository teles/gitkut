import { LOCALES } from "../../src/i18n";
import { buildSitemap } from "../../src/utils/blog";

// The pages of the site itself. Profiles are left out: being on Gitkut is not
// the same as asking to be listed for search engines.
export default defineEventHandler(async (event) => {
  setResponseHeader(event, "Content-Type", "application/xml; charset=utf-8");
  setResponseHeader(event, "Cache-Control", "public, max-age=3600");

  return buildSitemap(
    (await Promise.all(LOCALES.map((locale) => blogEntries(locale)))).flat(),
  );
});
