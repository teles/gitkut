import { SITE_URL } from "../utils/share";
import { I18N_KEY, LOCALE_COOKIE, pickLocale, translate, type Locale } from "../i18n";

const ONE_YEAR = 60 * 60 * 24 * 365;

// Decides the language once per visit and hands it to every component. The
// choice made with the switch is remembered in a cookie, so the server renders
// the page in that language next time.
export default defineNuxtPlugin((nuxtApp) => {
  const saved = useCookie<string | null>(LOCALE_COOKIE, {
    maxAge: ONE_YEAR,
    path: "/",
    sameSite: "lax",
  });
  const locale = useState<Locale>("gitkut-locale", () =>
    pickLocale({
      saved: saved.value,
      acceptLanguage: import.meta.server
        ? useRequestHeaders(["accept-language"])["accept-language"]
        : navigator.languages.join(","),
    }),
  );

  nuxtApp.vueApp.provide(I18N_KEY, {
    locale,
    setLocale(next) {
      locale.value = next;
      saved.value = next;
    },
  });

  const description = () => translate(locale.value, "meta.description");

  useHead({ htmlAttrs: { lang: () => locale.value } });
  // What apps show for a shared link. Profiles replace most of it.
  useSeoMeta({
    description,
    ogSiteName: "Gitkut",
    ogType: "website",
    ogTitle: () => `Gitkut - ${translate(locale.value, "landing.title")}`,
    ogDescription: description,
    ogUrl: SITE_URL,
    // A new version makes apps fetch the image again when it changes.
    ogImage: `${SITE_URL}/og.png?v=2`,
    ogImageType: "image/png",
    ogImageWidth: 1200,
    ogImageHeight: 630,
    twitterCard: "summary_large_image",
  });
});
