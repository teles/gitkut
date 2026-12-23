const PRODUCTION_API_ORIGIN = "https://api.gitkut.com";

// One year, this host only: `includeSubDomains` and `preload` would commit every
// other gitkut.com subdomain to HTTPS and are hard to take back.
const STRICT_TRANSPORT_SECURITY = "max-age=31536000";

/**
 * Headers sent with every page. `public/_headers` repeats them for the static
 * files Cloudflare Pages serves without running the server; a test keeps the
 * two in step.
 */
export function buildSecurityHeaders(apiUrl: string): Record<string, string> {
  return {
    "Content-Security-Policy": buildContentSecurityPolicy(apiUrl),
    "Strict-Transport-Security": STRICT_TRANSPORT_SECURITY,
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Permissions-Policy":
      "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  };
}

/**
 * The browser may only call the API this build is configured for, so a local
 * preview can reach a local API without production trusting localhost.
 */
export function buildContentSecurityPolicy(apiUrl: string): string {
  const apiOrigin = toOrigin(apiUrl) ?? PRODUCTION_API_ORIGIN;
  const connectSources = ["'self'", apiOrigin, "https://cloudflareinsights.com"];

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    // The API draws the card of a shared page.
    `img-src 'self' data: https://avatars.githubusercontent.com https://*.githubusercontent.com ${apiOrigin}`,
    `connect-src ${connectSources.join(" ")}`,
    "worker-src 'self'",
    "manifest-src 'self'",
  ].join("; ");
}

function toOrigin(url: string): string | null {
  try {
    const { origin, protocol } = new URL(url);

    return protocol === "https:" || protocol === "http:" ? origin : null;
  } catch {
    return null;
  }
}
