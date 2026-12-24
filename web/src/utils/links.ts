import { LINK_SITES } from "./linkSites";

/** The same limits the API enforces. */
export const MAX_LINKS = 6;
const LINK_MAX_LENGTH = 200;

/**
 * Cleans an address someone typed, or returns null when it is not one of a site.
 * Only https, and nothing that could hide where it leads: no user, no port, no
 * bare number. Without a scheme it is taken as https.
 */
export function normalizeLink(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const text = value.trim().replace(/^http:/i, "https:");
  const address = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  let url: URL;

  try {
    url = new URL(address);
  } catch {
    return null;
  }

  return url.protocol === "https:" &&
    !url.username &&
    !url.password &&
    !url.port &&
    /^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*$/.test(url.hostname) &&
    url.href.length <= LINK_MAX_LENGTH
    ? url.href
    : null;
}

export type LinkLook = {
  href: string;
  /** The name of a site everybody knows, or the address of any other. */
  label: string;
  /** The drawing of the site, or null for the globe. */
  icon: string | null;
};

/**
 * How a link shows on a page. The label always comes from where the link leads,
 * never from what its owner wrote, so none can pretend to be another site.
 */
export function describeLink(link: string): LinkLook | null {
  const href = normalizeLink(link);

  if (!href) {
    return null;
  }

  const { hostname } = new URL(href);
  const site = LINK_SITES.find(({ hosts }) =>
    hosts.some((host) => hostname === host || hostname.endsWith(`.${host}`)),
  );

  return {
    href,
    label: site?.name ?? hostname.replace(/^www\./, ""),
    icon: site?.path ?? null,
  };
}

export function describeLinks(links: string[]): LinkLook[] {
  return links.map(describeLink).filter((link): link is LinkLook => link !== null);
}

/** "dev.to/teles": an address without what every one of them has. */
export function shortAddress(href: string): string {
  return href.replace(/^https:\/\/(?:www\.)?/, "").replace(/\/$/, "");
}
