import { beforeEach, vi } from "vitest";
import { resumeGitHub } from "../github";

/**
 * No test reaches the real GitHub: what it would answer changes by the hour,
 * and a spent quota there would pause the calls of every test after it. A test
 * that cares what GitHub says stubs `fetch` itself, which replaces this.
 */
beforeEach(() => {
  resumeGitHub();
  vi.stubGlobal("fetch", async () => new Response(null, { status: 404 }));
});
