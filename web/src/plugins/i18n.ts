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

  useHead({
    htmlAttrs: { lang: () => locale.value },
    meta: [
      {
        name: "description",
        content: () => translate(locale.value, "meta.description"),
      },
    ],
  });
});
