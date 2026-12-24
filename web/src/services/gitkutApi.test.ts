import { http } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "../mocks/server";
import {
  deleteScrap,
  getEditableProfile,
  getFriends,
  getFriendship,
  getFriendSuggestions,
  getMe,
  getPublicProfile,
  getScraps,
  GitkutApiError,
  GitkutUnauthorizedError,
  postScrap,
  removeFriendship,
  requestFriendship,
  setShowReadme,
  setWhoCanWrite,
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

/** Answers one path of the API, and keeps the requests that reached it. */
function mockApi(path: string, response: Response): Request[] {
  const requests: Request[] = [];

  server.use(
    http.all(`https://api.test${path}`, ({ request }) => {
      requests.push(request.clone());

      // A body can be read only once, so every call gets its own copy.
      return response.clone();
    }),
  );

  return requests;
}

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
      friendRequests: 0,
      whoCanWrite: "anyone",
      showReadme: true,
    });
  });

  it("reads the friendship fields", () => {
    expect(
      toGitkutMe({ ...user, friendRequests: 2, whoCanWrite: "friends" }),
    ).toMatchObject({ friendRequests: 2, whoCanWrite: "friends" });
    expect(toGitkutMe({ ...user, whoCanWrite: "everyone" })).toMatchObject({
      whoCanWrite: "anyone",
    });
  });

  it("refuses something that is not a user", () => {
    expect(toGitkutMe({ error: "nope" })).toBeNull();
    expect(toGitkutMe(null)).toBeNull();
  });
});

describe("getMe", () => {
  it("answers null when nobody is signed in", async () => {
    mockApi("/api/me", Response.json({ error: "Unauthorized" }, { status: 401 }));

    expect(await getMe({ apiUrl: "https://api.test" })).toBeNull();
  });

  it("asks GitHub again only when told to", async () => {
    const requests = mockApi("/api/me", Response.json(user));

    await getMe({ apiUrl: "https://api.test" });
    await getMe({ apiUrl: "https://api.test", refresh: true });

    expect(requests[0]?.url).toBe("https://api.test/api/me");
    expect(requests[1]?.url).toBe("https://api.test/api/me?refresh=1");
  });
});

describe("scraps", () => {
  it("asks for a page of someone's scraps", async () => {
    const requests = mockApi(
      "/api/profiles/:slug/scraps",
      Response.json({ scraps: [scrap], page: 2, pageSize: 10, total: 11 }),
    );

    const page = await getScraps("teles", { apiUrl: "https://api.test", page: 2 });

    expect(requests[0]?.url).toBe("https://api.test/api/profiles/teles/scraps?page=2");
    expect(page.scraps).toHaveLength(1);
    expect(page.total).toBe(11);
  });

  it("keeps an odd slug inside its own path segment", async () => {
    const requests = mockApi(
      "/api/profiles/:slug/scraps",
      Response.json({ scraps: [], page: 1, pageSize: 10, total: 0 }),
    );

    await getScraps("../me?x=1", { apiUrl: "https://api.test" });

    expect(requests[0]?.url).toBe(
      "https://api.test/api/profiles/..%2Fme%3Fx%3D1/scraps",
    );
  });

  it("refuses a list that is not shaped like one", async () => {
    mockApi(
      "/api/profiles/:slug/scraps",
      Response.json({ scraps: [{ id: 1 }], page: 1, pageSize: 10, total: 1 }),
    );

    await expect(getScraps("teles", { apiUrl: "https://api.test" })).rejects.toThrow(
      GitkutApiError,
    );
  });

  it("posts the message as JSON, with the session cookie", async () => {
    const requests = mockApi(
      "/api/profiles/:slug/scraps",
      Response.json({ scrap }, { status: 201 }),
    );

    const posted = await postScrap("teles", "Oi!", "https://api.test");

    expect(requests[0]?.url).toBe("https://api.test/api/profiles/teles/scraps");
    expect(requests[0]?.method).toBe("POST");
    expect(requests[0]?.credentials).toBe("include");
    expect(await requests[0]?.json()).toEqual({ message: "Oi!" });
    expect(requests[0]?.headers.get("content-type")).toBe("application/json");
    expect(posted.id).toBe("scrap-1");
  });

  it("carries the reason the API gave for refusing", async () => {
    mockApi(
      "/api/profiles/:slug/scraps",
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
    mockApi(
      "/api/profiles/:slug/scraps",
      Response.json({ error: "Unauthorized" }, { status: 401 }),
    );

    await expect(postScrap("teles", "Oi!", "https://api.test")).rejects.toThrow(
      GitkutUnauthorizedError,
    );
  });

  it("deletes by id", async () => {
    const requests = mockApi("/api/scraps/:id", Response.json({ ok: true }));

    await deleteScrap("abc/../x", "https://api.test");

    expect(requests[0]?.url).toBe("https://api.test/api/scraps/abc%2F..%2Fx");
    expect(requests[0]?.method).toBe("DELETE");
  });
});

describe("friends", () => {
  const friend = {
    username: "octocat",
    name: "The Octocat",
    avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
    slug: "octocat",
  };

  it("asks for a page of someone's friends", async () => {
    const requests = mockApi(
      "/api/profiles/:slug/friends",
      Response.json({ friends: [friend], page: 2, pageSize: 24, total: 25 }),
    );

    const page = await getFriends("teles", { apiUrl: "https://api.test", page: 2 });

    expect(requests[0]?.url).toBe("https://api.test/api/profiles/teles/friends?page=2");
    expect(page.friends).toEqual([friend]);
  });

  it("refuses a friend without a name", async () => {
    mockApi(
      "/api/profiles/:slug/friends",
      Response.json({
        friends: [{ ...friend, name: null }],
        page: 1,
        pageSize: 24,
        total: 1,
      }),
    );

    await expect(getFriends("teles", { apiUrl: "https://api.test" })).rejects.toThrow(
      GitkutApiError,
    );
  });

  it("reads where two people stand", async () => {
    mockApi(
      "/api/profiles/:slug/friendship",
      Response.json({
        relation: "received",
        since: null,
        inCommon: { total: 1, friends: [friend] },
      }),
    );

    expect(await getFriendship("mona", { apiUrl: "https://api.test" })).toEqual({
      relation: "received",
      since: null,
      inCommon: { total: 1, friends: [friend] },
      compliments: null,
    });
  });

  it("refuses a relation it does not know", async () => {
    mockApi(
      "/api/profiles/:slug/friendship",
      Response.json({
        relation: "enemies",
        since: null,
        inCommon: { total: 0, friends: [] },
      }),
    );

    await expect(getFriendship("mona", { apiUrl: "https://api.test" })).rejects.toThrow(
      GitkutApiError,
    );
  });

  it("sends and undoes requests with the session cookie", async () => {
    const requests = mockApi(
      "/api/profiles/:slug/friendship",
      Response.json({ relation: "sent", since: null }),
    );

    expect(await requestFriendship("mona", "https://api.test")).toEqual({
      relation: "sent",
      since: null,
    });
    await removeFriendship("mona", "https://api.test");

    expect(requests[0]?.url).toBe("https://api.test/api/profiles/mona/friendship");
    expect(requests[0]).toMatchObject({
      method: "POST",
      credentials: "include",
    });
    expect(requests[1]).toMatchObject({ method: "DELETE" });
  });

  it("explains the daily limit", async () => {
    mockApi(
      "/api/profiles/:slug/friendship",
      Response.json({ code: "rate_limited" }, { status: 429 }),
    );

    await expect(requestFriendship("mona", "https://api.test")).rejects.toMatchObject({
      status: 429,
      code: "rate_limited",
    });
  });

  it("reads suggestions with their reasons", async () => {
    mockApi(
      "/api/friends/suggestions",
      Response.json({
        suggestions: [{ ...friend, reason: "mutual" }],
        total: 1,
        followingNotOnGitkut: 40,
        unavailable: false,
      }),
    );

    const answer = await getFriendSuggestions({ apiUrl: "https://api.test" });

    expect(answer.suggestions[0]?.reason).toBe("mutual");
    expect(answer.followingNotOnGitkut).toBe(40);
  });

  it("saves who can write on the scrapbook", async () => {
    const requests = mockApi(
      "/api/scrapbook/settings",
      Response.json({ whoCanWrite: "friends" }),
    );

    expect(await setWhoCanWrite("friends", "https://api.test")).toBe("friends");
    expect(await requests[0]?.json()).toEqual({ whoCanWrite: "friends" });
  });

  it("saves whether the README shows on the page", async () => {
    const requests = mockApi(
      "/api/profile/readme",
      Response.json({ showReadme: false }),
    );

    expect(await setShowReadme(false, "https://api.test")).toBe(false);
    expect(await requests[0]?.json()).toEqual({ show: false });
  });
});

describe("getPublicProfile", () => {
  const profile = {
    slug: "teles",
    displayName: "Teles",
    gitkutBio: null,
    mood: "Hacking",
    currentlyHackingOn: null,
    theme: "classic-blue",
    isPublic: true,
    createdAt: "2026-05-10T17:33:47.240Z",
    updatedAt: "2026-05-10T17:33:47.240Z",
  };

  it("reads who can write on the scrapbook, when the API says", async () => {
    mockApi(
      "/api/profiles/:slug",
      Response.json({
        profile: { ...profile, whoCanWrite: "friends" },
        user,
        repos: [],
      }),
    );

    const answer = await getPublicProfile("teles", "https://api.test");

    expect(answer.profile.whoCanWrite).toBe("friends");
  });

  it("still reads a profile from an API that does not say", async () => {
    mockApi("/api/profiles/:slug", Response.json({ profile, user, repos: [] }));

    const answer = await getPublicProfile("teles", "https://api.test");

    expect(answer.profile.whoCanWrite).toBeUndefined();
  });

  it("tells unknown totals from an API that does not send them", async () => {
    mockApi(
      "/api/profiles/:slug",
      Response.json({ profile, user, repos: [], repoStats: null }),
    );
    expect((await getPublicProfile("teles", "https://api.test")).repoStats).toBeNull();

    mockApi(
      "/api/profiles/:slug",
      Response.json({ profile, user: { ...user, publicRepos: 0 }, repos: [] }),
    );

    const old = await getPublicProfile("teles", "https://api.test");

    expect(old.featuredRepos).toEqual([]);
    expect(old.repoStats).toEqual({ stars: 0, mainLanguage: null });
  });
});

describe("getEditableProfile", () => {
  const record = {
    slug: "teles",
    username: "teles",
    avatarUrl: "https://avatars.test/1",
    followers: 1,
    publicRepos: 2,
    location: null,
    name: "Teles",
    githubBio: null,
    displayName: null,
    gitkutBio: "Oi",
    mood: "",
    currentlyHackingOn: null,
  };

  it("reads what the edit page needs", async () => {
    mockApi(
      "/api/profile",
      Response.json({
        ...record,
        featuredRepos: [
          { id: 1, name: "gitkut", url: "https://github.com/teles/gitkut" },
        ],
      }),
    );

    expect(await getEditableProfile({ apiUrl: "https://api.test" })).toMatchObject({
      githubName: "Teles",
      bio: "Oi",
      featuredRepos: [{ id: 1, name: "gitkut" }],
    });
  });

  it("refuses an answer without the chosen repositories, which saving would erase", async () => {
    mockApi("/api/profile", Response.json(record));

    await expect(getEditableProfile({ apiUrl: "https://api.test" })).rejects.toThrow();
  });
});
