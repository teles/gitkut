import { defineEventHandler, setResponseHeader } from "h3";
import { buildSecurityHeaders } from "../../src/utils/securityHeaders";

export default defineEventHandler((event) => {
  if (import.meta.dev) {
    return;
  }

  const { apiUrl } = useRuntimeConfig(event).public;

  for (const [header, value] of Object.entries(buildSecurityHeaders(apiUrl))) {
    setResponseHeader(event, header, value);
  }
});
