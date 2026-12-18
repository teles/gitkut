import { afterEach, describe, expect, it, vi } from "vitest";
import {
  deleteScrap,
  getMe,
  getScraps,
  GitkutApiError,
  GitkutUnauthorizedError,
  postScrap,
  toGitkutMe,
} from "./gitkutApi";

const user = {
  id: 762639,
  username: "teles",
  name: "Teles",
  avatarUrl: "https://avatars.githubusercontent.com/u/762639?v=4",
  url: "https://github.com/teles",
  bio: null,
  followers: 196,
  following: 97,
  publicRepos: 121,
  githubCreatedAt: "2011-05-04T19:38:47Z",
};

const scrap = {
  id: "scrap-1",
  authorName: "The Octocat",
  authorUsername: "octocat",
  authorAvatarUrl: null,
  authorSlug: "octocat",
  message: "Oi!",
  createdAt: "2026-12-18T12:00:00.000Z",
};

function stubFetch(response: Response) {
  // A body can be read only once, so every call gets its own copy.
  const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) =>
    response.clone(),
  );

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("toGitkutMe", () => {
  it("reads the scrapbook fields", () => {
    expect(
      toGitkutMe({
        ...user,
        slug: "teles-dev",
        newScraps: 3,
        scrapsSeenAt: "2026-12-01",
      }),
    ).toMatchObject({ slug: "teles-dev", newScraps: 3, scrapsSeenAt: "2026-12-01" });
  });

  it("works with an API that does not send them yet", () => {
    expect(toGitkutMe(user)).toMatchObject({
      username: "teles",
      slug: "teles",
      newScraps: 0,
      scrapsSeenAt: null,
    });
  });

  it("refuses something that is not a user", () => {
    expect(toGitkutMe({ error: "nope" })).toBeNull();
    expect(toGitkutMe(null)).toBeNull();
  });
});

describe("getMe", () => {
  it("answers null when nobody is signed in", async () => {
    stubFetch(Response.json({ error: "Unauthorized" }, { status: 401 }));

    expect(await getMe({ apiUrl: "https://api.test" })).toBeNull();
  });

  it("asks GitHub again only when told to", async () => {
    const fetchMock = stubFetch(Response.json(user));

    await getMe({ apiUrl: "https://api.test" });
    await getMe({ apiUrl: "https://api.test", refresh: true });

    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://api.test/api/me");
    expect(fetchMock.mock.calls[1]?.[0]).toBe("https://api.test/api/me?refresh=1");
  });
});

describe("scraps", () => {
  it("asks for a page of someone's scraps", async () => {
    const fetchMock = stubFetch(
      Response.json({ scraps: [scrap], page: 2, pageSize: 10, total: 11 }),
    );

    const page = await getScraps("teles", { apiUrl: "https://api.test", page: 2 });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://api.test/api/profiles/teles/scraps?page=2",
    );
    expect(page.scraps).toHaveLength(1);
    expect(page.total).toBe(11);
  });

  it("keeps an odd slug inside its own path segment", async () => {
    const fetchMock = stubFetch(
      Response.json({ scraps: [], page: 1, pageSize: 10, total: 0 }),
    );

    await getScraps("../me?x=1", { apiUrl: "https://api.test" });

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://api.test/api/profiles/..%2Fme%3Fx%3D1/scraps",
    );
  });

  it("refuses a list that is not shaped like one", async () => {
    stubFetch(Response.json({ scraps: [{ id: 1 }], page: 1, pageSize: 10, total: 1 }));

    await expect(getScraps("teles", { apiUrl: "https://api.test" })).rejects.toThrow(
      GitkutApiError,
    );
  });

  it("posts the message as JSON, with the session cookie", async () => {
    const fetchMock = stubFetch(Response.json({ scrap }, { status: 201 }));

    const posted = await postScrap("teles", "Oi!", "https://api.test");
    const init = fetchMock.mock.calls[0]?.[1];

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://api.test/api/profiles/teles/scraps",
    );
    expect(init?.method).toBe("POST");
    expect(init?.credentials).toBe("include");
    expect(init?.body).toBe(JSON.stringify({ message: "Oi!" }));
    expect(new Headers(init?.headers).get("content-type")).toBe("application/json");
    expect(posted.id).toBe("scrap-1");
  });

  it("carries the reason the API gave for refusing", async () => {
    stubFetch(
      Response.json(
        { error: "Too many scraps.", code: "rate_limited" },
        { status: 429 },
      ),
    );

    const failure = await postScrap("teles", "Oi!", "https://api.test").catch(
      (cause: unknown) => cause,
    );

    expect(failure).toBeInstanceOf(GitkutApiError);
    expect(failure).toMatchObject({ status: 429, code: "rate_limited" });
  });

  it("says when the session has ended", async () => {
    stubFetch(Response.json({ error: "Unauthorized" }, { status: 401 }));

    await expect(postScrap("teles", "Oi!", "https://api.test")).rejects.toThrow(
      GitkutUnauthorizedError,
    );
  });

  it("deletes by id", async () => {
    const fetchMock = stubFetch(Response.json({ ok: true }));

    await deleteScrap("abc/../x", "https://api.test");

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://api.test/api/scraps/abc%2F..%2Fx",
    );
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe("DELETE");
  });
});
