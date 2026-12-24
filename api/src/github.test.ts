import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  exchangeCodeForToken,
  fetchGitHubAccount,
  fetchGitHubUserById,
  fetchPublicReposById,
  GitHubPausedError,
  GitHubRequestError,
} from "./github";

const NOW = Date.parse("2026-12-18T12:00:00Z");
const MINUTE = 60 * 1000;

type FetchInit = { signal?: AbortSignal };

function stubGitHub(respond: () => Response | Promise<Response>) {
  const fetchMock = vi.fn(async (_url: string, _init?: FetchInit) => respond());

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("asking GitHub", () => {
  it("never waits for an answer without a limit", async () => {
    const fetchMock = stubGitHub(() => Response.json([]));

    await fetchPublicReposById(1);
    await fetchGitHubAccount("teles");
    await exchangeCodeForToken({
      clientId: "id",
      clientSecret: "secret",
      code: "code",
      redirectUri: "https://api.gitkut.com/auth/github/callback",
    });

    expect(fetchMock).toHaveBeenCalledTimes(3);

    for (const [, init] of fetchMock.mock.calls) {
      expect(init?.signal).toBeInstanceOf(AbortSignal);
    }
  });

  it("leaves GitHub alone for a moment after it fails", async () => {
    const fetchMock = stubGitHub(() => new Response("", { status: 502 }));

    await expect(fetchGitHubUserById(1)).rejects.toBeInstanceOf(GitHubRequestError);
    await expect(fetchGitHubUserById(1)).rejects.toBeInstanceOf(GitHubPausedError);
    await expect(fetchPublicReposById(1)).rejects.toBeInstanceOf(GitHubPausedError);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.setSystemTime(NOW + MINUTE);
    await expect(fetchGitHubUserById(1)).rejects.toBeInstanceOf(GitHubRequestError);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does the same when GitHub does not answer at all", async () => {
    const fetchMock = stubGitHub(() => Promise.reject(new Error("timed out")));

    await expect(fetchGitHubUserById(1)).rejects.toThrow("timed out");
    await expect(fetchGitHubUserById(1)).rejects.toBeInstanceOf(GitHubPausedError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("waits for the hour to turn once its requests are spent", async () => {
    const reset = (NOW + 20 * MINUTE) / 1000;
    const fetchMock = stubGitHub(
      () =>
        new Response("", {
          status: 403,
          headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": String(reset) },
        }),
    );

    await expect(fetchGitHubUserById(1)).rejects.toBeInstanceOf(GitHubRequestError);

    vi.setSystemTime(NOW + 19 * MINUTE);
    await expect(fetchGitHubUserById(1)).rejects.toBeInstanceOf(GitHubPausedError);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.setSystemTime(NOW + 21 * MINUTE);
    await expect(fetchGitHubUserById(1)).rejects.toBeInstanceOf(GitHubRequestError);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("goes on asking after an answer that is not a failure of GitHub", async () => {
    const fetchMock = stubGitHub(() => new Response("", { status: 404 }));

    expect(await fetchGitHubAccount("nobody")).toBeNull();
    expect(await fetchGitHubAccount("nobody")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("says so when GitHub refuses to exchange a sign-in code", async () => {
    stubGitHub(() => new Response("<html>", { status: 502 }));

    await expect(
      exchangeCodeForToken({
        clientId: "id",
        clientSecret: "secret",
        code: "code",
        redirectUri: "https://api.gitkut.com/auth/github/callback",
      }),
    ).rejects.toBeInstanceOf(GitHubRequestError);
  });
});
