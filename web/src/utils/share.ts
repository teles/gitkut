import { DEFAULT_LOCALE, translate } from "../i18n";
import type { GitkutPublicProfile } from "../types/gitkut";

export const SITE_URL = "https://gitkut.com";
const DESCRIPTION_LENGTH = 160;

/**
 * What an app shows when someone shares a profile. It is in the owner's
 * language, like the image: the app does not say who will read it.
 */
export function profileShareMeta(shared: GitkutPublicProfile, apiUrl: string) {
  const { profile, user } = shared;
  const locale = profile.locale ?? DEFAULT_LOCALE;
  const name = profile.displayName || user.name || user.username;
  const title = `${name} (@${user.username}) | Gitkut`;
  const description =
    shorten(user.bio ?? "") || translate(locale, "share.description", { name });
  // The version changes with the profile, so apps fetch the new image.
  const version = Date.parse(profile.updatedAt) || 0;

  return {
    title,
    description,
    url: `${SITE_URL}/${profile.slug}`,
    image: `${apiUrl}/api/profiles/${encodeURIComponent(profile.slug)}/card.png?v=${version}`,
    imageAlt: translate(locale, "share.imageAlt", { name }),
    ogLocale: locale === "pt-BR" ? "pt_BR" : "en_US",
  };
}

function shorten(text: string): string {
  const characters = [...text.replace(/\s+/g, " ").trim()];

  return characters.length <= DESCRIPTION_LENGTH
    ? characters.join("")
    : `${characters
        .slice(0, DESCRIPTION_LENGTH - 1)
        .join("")
        .trimEnd()}…`;
}
