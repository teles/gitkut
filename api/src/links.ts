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

/** The addresses of a page, clean and in order, or null when one is not valid. */
export function readLinks(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length > MAX_LINKS) {
    return null;
  }

  const links = value.map(normalizeLink);

  return links.every((link) => link !== null) && new Set(links).size === links.length
    ? (links as string[])
    : null;
}

/** The valid addresses among some, each of them once. */
export function pickLinks(values: unknown[]): string[] {
  return [
    ...new Set(values.map(normalizeLink).filter((link): link is string => !!link)),
  ];
}
