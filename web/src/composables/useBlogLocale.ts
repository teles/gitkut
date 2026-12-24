import { watch } from "vue";
import { isLocale, useGitkutI18n } from "../i18n";

/**
 * The language of the blog. A link can bring it (?lang=pt-BR), so a shared post
 * opens in the language it was shared in. That is for this visit only: the
 * choice someone made with the switch stays saved.
 */
export function useBlogLocale() {
  const route = useRoute();
  const router = useRouter();
  const { locale } = useGitkutI18n();

  if (isLocale(route.query.lang)) {
    locale.value = route.query.lang;
  }

  watch(locale, (lang) => {
    if (route.query.lang) {
      void router.replace({ query: { ...route.query, lang } });
    }
  });

  return locale;
}
