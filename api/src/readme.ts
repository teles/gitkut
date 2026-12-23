import { type DefaultTreeAdapterTypes, parseFragment } from "parse5";
import {
  fetchReadmeHtml,
  GitHubRequestError,
  type GitHubAppCredentials,
} from "./github.js";
import {
  type AfterResponse,
  GITHUB_DATA_FRESH_FOR_MS,
  type RepoCacheStore,
} from "./publicRepos.js";

/** The public repository whose README shows on its owner's profile. */
export const README_REPO = ".gitkut";

const MAX_NODES = 1500;
const MAX_CHARACTERS = 30_000;
const MAX_DEPTH = 30;
const MAX_HTML_LENGTH = 150_000;
const KEEP_FOR_SECONDS = 24 * 60 * 60;

/**
 * A README as data instead of HTML: a text, or an element with its attributes
 * and children. Only what is listed here exists, so the site can show it
 * without ever handling markup someone else wrote.
 */
export type ReadmeNode = string | ReadmeElement;
export type ReadmeElement = {
  tag: string;
  attrs?: Record<string, string>;
  children?: ReadmeNode[];
};
export type Readme = { nodes: ReadmeNode[]; truncated: boolean };

// The titles of a README start below the title of the card it is in.
const TAGS: Record<string, string> = {
  p: "p",
  br: "br",
  hr: "hr",
  h1: "h3",
  h2: "h4",
  h3: "h5",
  h4: "h6",
  h5: "h6",
  h6: "h6",
  strong: "strong",
  b: "strong",
  em: "em",
  i: "em",
  del: "del",
  s: "del",
  sub: "sub",
  sup: "sup",
  kbd: "kbd",
  code: "code",
  pre: "pre",
  blockquote: "blockquote",
  ul: "ul",
  ol: "ol",
  li: "li",
  div: "div",
  table: "table",
  thead: "thead",
  tbody: "tbody",
  tr: "tr",
  th: "th",
  td: "td",
  details: "details",
  summary: "summary",
};
const EMPTY_TAGS = new Set(["br", "hr"]);
const ALIGNABLE = new Set(["p", "div", "h3", "h4", "h5", "h6", "th", "td"]);
// Gone with everything inside. Any other unknown tag only loses itself.
const DROPPED = new Set([
  "script",
  "style",
  "template",
  "svg",
  "math",
  "iframe",
  "object",
  "embed",
  "video",
  "audio",
  "form",
  "select",
  "textarea",
  "button",
  "noscript",
  "title",
]);

type Source = DefaultTreeAdapterTypes.ChildNode;

/** Keeps the allowed part of the HTML GitHub renders for a README. */
export function readmeFromHtml(html: string, username: string): Readme {
  const repo = `${encodeURIComponent(username)}/${README_REPO}`;
  const pages = `https://github.com/${repo}/blob/HEAD/`;
  const files = `https://raw.githubusercontent.com/${repo}/HEAD/`;
  let nodes = 0;
  let characters = 0;
  let truncated = html.length > MAX_HTML_LENGTH;

  function convertAll(children: Source[], depth: number): ReadmeNode[] {
    return children.flatMap((child) => convert(child, depth));
  }

  function convert(node: Source, depth: number): ReadmeNode[] {
    if (nodes >= MAX_NODES || characters >= MAX_CHARACTERS || depth > MAX_DEPTH) {
      truncated = true;

      return [];
    }

    if (node.nodeName === "#text") {
      const { value } = node as DefaultTreeAdapterTypes.TextNode;

      nodes += 1;
      characters += value.length;

      return [value];
    }

    if (!("tagName" in node) || DROPPED.has(node.tagName)) {
      return [];
    }

    const { tagName } = node;
    const attrs = Object.fromEntries(
      node.attrs.map(({ name, value }) => [name, value]),
    );

    if (tagName === "img") {
      nodes += 1;

      return image(attrs, files);
    }

    if (tagName === "input") {
      return attrs.type === "checkbox" ? ["checked" in attrs ? "☑ " : "☐ "] : [];
    }

    // The link GitHub puts beside every title, which has nothing to read.
    if (tagName === "a" && attrs.class?.split(" ").includes("anchor")) {
      return [];
    }

    nodes += 1;

    const children = convertAll(node.childNodes, depth + 1);

    if (tagName === "a") {
      const href = link(attrs.href, pages);

      return href ? [{ tag: "a", attrs: { href }, children }] : children;
    }

    const tag = Object.hasOwn(TAGS, tagName) ? TAGS[tagName] : undefined;

    if (!tag) {
      return children;
    }

    const element: ReadmeElement = { tag };
    const align = attrs.align?.toLowerCase();

    if (ALIGNABLE.has(tag) && (align === "center" || align === "right")) {
      element.attrs = { align };
    }

    if (tag === "ol" && /^\d{1,6}$/.test(attrs.start ?? "")) {
      element.attrs = { start: attrs.start ?? "1" };
    }

    if (!EMPTY_TAGS.has(tag)) {
      element.children = children;
    }

    return [element];
  }

  const fragment = parseFragment(html.slice(0, MAX_HTML_LENGTH));

  return { nodes: trim(convertAll(fragment.childNodes, 0)), truncated };
}

function trim(nodes: ReadmeNode[]): ReadmeNode[] {
  return nodes.filter((node) => typeof node !== "string" || node.trim());
}

function link(href: string | undefined, base: string): string | null {
  // A title inside the README: the card has no such places to jump to.
  if (!href || href.startsWith("#")) {
    return null;
  }

  const url = parseUrl(href, base);

  return url && ["https:", "http:", "mailto:"].includes(url.protocol)
    ? url.toString()
    : null;
}

/**
 * GitHub already serves every image of a README from its own servers. Any other
 * address is left out, so nobody learns who visits a profile.
 */
function image(attrs: Record<string, string>, base: string): ReadmeNode[] {
  const url = attrs.src ? parseUrl(attrs.src, base) : null;
  const alt = attrs.alt ?? "";

  if (url?.hostname === "github.com") {
    const file = /^\/([^/]+\/[^/]+)\/(?:raw|blob)\/(.+)$/.exec(url.pathname);

    if (file) {
      url.hostname = "raw.githubusercontent.com";
      url.pathname = `/${file[1]}/${file[2]}`;
      url.search = "";
    }
  }

  if (
    !url ||
    url.protocol !== "https:" ||
    url.port ||
    !url.hostname.endsWith(".githubusercontent.com")
  ) {
    return alt ? [alt] : [];
  }

  const kept: Record<string, string> = { src: url.toString(), alt };

  for (const side of ["width", "height"]) {
    if (/^[1-9]\d{0,3}(px)?$/.test(attrs[side] ?? "")) {
      kept[side] = String(parseInt(attrs[side] ?? "", 10));
    }
  }

  return [{ tag: "img", attrs: kept }];
}

function parseUrl(value: string, base: string): URL | null {
  try {
    const url = new URL(value, base);

    url.username = "";
    url.password = "";

    return url;
  } catch {
    return null;
  }
}

type CachedReadme = { fetchedAt: number; readme: Readme | null };

/**
 * The README someone keeps for Gitkut, or null when they have none. Served from
 * the cache while fresh, and from an older copy when GitHub fails. Never throws.
 */
export async function loadReadme(options: {
  username: string;
  cacheOrigin: string;
  credentials?: GitHubAppCredentials;
  cache?: RepoCacheStore | null;
  freshForMs?: number;
  /** Serves an old copy right away and renews it after the response. */
  afterResponse?: AfterResponse;
  now?: number;
}): Promise<Readme | null> {
  const now = options.now ?? Date.now();
  const cache = options.cache ?? null;
  const cacheKey = `${options.cacheOrigin}/__cache/github/readme/v1/${encodeURIComponent(
    options.username.toLowerCase(),
  )}`;
  const cached = cache ? await readCached(cache, cacheKey) : null;

  if (
    cached &&
    now - cached.fetchedAt < (options.freshForMs ?? GITHUB_DATA_FRESH_FOR_MS)
  ) {
    return cached.readme;
  }

  if (cached && options.afterResponse) {
    options.afterResponse(loadReadme({ ...options, afterResponse: undefined }));

    return cached.readme;
  }

  let readme: Readme | null;

  try {
    const html = await fetchReadmeHtml(
      options.username,
      README_REPO,
      options.credentials,
    );
    const parsed = html === null ? null : readmeFromHtml(html, options.username);

    readme = parsed?.nodes.length ? parsed : null;
  } catch (cause) {
    console.error("Failed to load a README from GitHub.", {
      username: options.username,
      fallback: cached ? "stale-cache" : "none",
      ...(cause instanceof GitHubRequestError
        ? { status: cause.status, rateLimitRemaining: cause.rateLimitRemaining }
        : { error: cause instanceof Error ? cause.message : String(cause) }),
    });

    return cached?.readme ?? null;
  }

  if (cache) {
    try {
      await cache.put(
        cacheKey,
        new Response(JSON.stringify({ fetchedAt: now, readme }), {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": `public, max-age=${KEEP_FOR_SECONDS}`,
          },
        }),
      );
    } catch (cause) {
      console.error("Failed to cache a README.", cause);
    }
  }

  return readme;
}

async function readCached(
  cache: RepoCacheStore,
  cacheKey: string,
): Promise<CachedReadme | null> {
  try {
    const response = await cache.match(cacheKey);
    const value = response ? ((await response.json()) as Partial<CachedReadme>) : null;

    return value && typeof value.fetchedAt === "number" && value.readme !== undefined
      ? { fetchedAt: value.fetchedAt, readme: value.readme }
      : null;
  } catch {
    return null;
  }
}
