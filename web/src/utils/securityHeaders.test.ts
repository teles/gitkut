import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy, buildSecurityHeaders } from "./securityHeaders";

function connectSources(policy: string): string[] {
  const directive = policy
    .split("; ")
    .find((entry) => entry.startsWith("connect-src "));

  return directive?.split(" ").slice(1) ?? [];
}

describe("buildContentSecurityPolicy", () => {
  it("lets the browser call the production API and nothing local", () => {
    const policy = buildContentSecurityPolicy("https://api.gitkut.com");

    expect(connectSources(policy)).toEqual([
      "'self'",
      "https://api.gitkut.com",
      "https://cloudflareinsights.com",
    ]);
    expect(policy).not.toContain("localhost");
  });

  it("follows the configured API when the build points somewhere else", () => {
    const policy = buildContentSecurityPolicy("http://localhost:8787/api");

    expect(connectSources(policy)).toContain("http://localhost:8787");
    expect(connectSources(policy)).not.toContain("https://api.gitkut.com");
  });

  it.each(["", "not a url", "javascript:alert(1)"])(
    "falls back to the production API for the unusable value %j",
    (apiUrl) => {
      expect(connectSources(buildContentSecurityPolicy(apiUrl))).toContain(
        "https://api.gitkut.com",
      );
    },
  );
});

describe("buildSecurityHeaders", () => {
  it("tells browsers to keep using HTTPS for a year", () => {
    expect(buildSecurityHeaders("https://api.gitkut.com")).toMatchObject({
      "Strict-Transport-Security": "max-age=31536000",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
    });
  });

  it("matches the headers Cloudflare Pages sends with static files", () => {
    const headersFile = readFileSync(
      fileURLToPath(new URL("../../public/_headers", import.meta.url)),
      "utf8",
    );
    const staticHeaders = Object.fromEntries(
      headersFile
        .split("\n")
        .filter((line) => line.startsWith("  "))
        .map((line) => {
          const separator = line.indexOf(":");

          return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
        }),
    );

    expect(staticHeaders).toEqual(buildSecurityHeaders("https://api.gitkut.com"));
  });
});
