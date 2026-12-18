import { inject, ref, type InjectionKey, type Ref } from "vue";
import { messages, type Locale, type MessageKey, type MessageParams } from "./messages";

export type { Locale, MessageKey } from "./messages";

export const LOCALES: Locale[] = ["en", "pt-BR"];
export const DEFAULT_LOCALE: Locale = "en";
/** Remembers the language someone picked with the switch. */
export const LOCALE_COOKIE = "gitkut_lang";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as string[]).includes(value);
}

/**
 * The language to show: the one the visitor picked before, or else the first
 * language their browser asks for that Gitkut speaks.
 */
export function pickLocale(input: {
  saved?: string | null;
  acceptLanguage?: string | null;
}): Locale {
  if (isLocale(input.saved)) {
    return input.saved;
  }

  for (const language of parseAcceptLanguage(input.acceptLanguage ?? "")) {
    if (language === "pt" || language.startsWith("pt-")) {
      return "pt-BR";
    }

    if (language === "en" || language.startsWith("en-")) {
      return "en";
    }
  }

  return DEFAULT_LOCALE;
}

export function translate<K extends MessageKey>(
  locale: Locale,
  key: K,
  ...params: MessageParams<K>
): string {
  const message = messages[locale][key] as string | ((value: unknown) => string);

  return typeof message === "function" ? message(params[0]) : message;
}

export type GitkutI18n = {
  locale: Ref<Locale>;
  setLocale(locale: Locale): void;
};

export const I18N_KEY: InjectionKey<GitkutI18n> = Symbol("gitkut-i18n");

// Used where nothing provides a language: Storybook and component tests.
const standaloneLocale = ref<Locale>(DEFAULT_LOCALE);
const standalone: GitkutI18n = {
  locale: standaloneLocale,
  setLocale(locale) {
    standaloneLocale.value = locale;
  },
};

export function useGitkutI18n() {
  const { locale, setLocale } = inject(I18N_KEY, standalone);

  function t<K extends MessageKey>(key: K, ...params: MessageParams<K>): string {
    return translate(locale.value, key, ...params);
  }

  return { locale, setLocale, t };
}

// "pt-BR,pt;q=0.9,en;q=0.8" -> ["pt-br", "pt", "en"], most wanted first.
function parseAcceptLanguage(header: string): string[] {
  return header
    .split(",")
    .map((part, index) => {
      const [tag = "", ...options] = part.trim().split(";");
      const quality = options
        .map((option) => option.trim())
        .find((option) => option.startsWith("q="));
      const weight = quality === undefined ? 1 : Number(quality.slice(2));

      return {
        tag: tag.trim().toLowerCase(),
        weight: Number.isFinite(weight) ? weight : 0,
        index,
      };
    })
    .filter((entry) => entry.tag && entry.weight > 0)
    .sort((left, right) => right.weight - left.weight || left.index - right.index)
    .map((entry) => entry.tag);
}
