import { DEFAULT_LOCALE, translate, type Locale } from "../i18n";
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
    image: profileCardUrl(apiUrl, profile.slug, version),
    imageAlt: translate(locale, "share.imageAlt", { name }),
    ogLocale: locale === "pt-BR" ? "pt_BR" : "en_US",
  };
}

/** What an app shows for the link of an invite, in the language of who sends it. */
export function inviteShareMeta(shared: GitkutPublicProfile, apiUrl: string) {
  const { profile, user } = shared;
  const locale = profile.locale ?? DEFAULT_LOCALE;
  const name = profile.displayName || user.name || user.username;
  const title = translate(locale, "invitePage.title", { name });
  const version = Date.parse(profile.updatedAt) || 0;

  return {
    title,
    description: translate(locale, "share.invite.description", { name }),
    url: `${SITE_URL}/invite/${profile.slug}`,
    image: `${apiUrl}/api/profiles/${encodeURIComponent(profile.slug)}/invite.png?v=${version}`,
    imageAlt: title,
    ogLocale: locale === "pt-BR" ? "pt_BR" : "en_US",
  };
}

/** The image of a shared page. A new version makes apps and browsers ask again. */
export function profileCardUrl(apiUrl: string, slug: string, version: number): string {
  return `${apiUrl}/api/profiles/${encodeURIComponent(slug)}/card.png?v=${version}`;
}

/** The images someone can put in their GitHub README. */
export type BadgeFile = "badge.svg" | "badge-card.svg" | "badge-scraps.svg";

export function badgeUrl(
  apiUrl: string,
  slug: string,
  file: BadgeFile,
  locale: Locale,
): string {
  return `${apiUrl}/api/profiles/${encodeURIComponent(slug)}/${file}?lang=${locale}`;
}

/** The badge as Markdown, linked to the page, all in one language. */
export function badgeMarkdown(
  apiUrl: string,
  slug: string,
  file: BadgeFile,
  locale: Locale,
): string {
  const alt = translate(locale, "readme.alt");

  return `[![${alt}](${badgeUrl(apiUrl, slug, file, locale)})](${SITE_URL}/${slug})`;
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
