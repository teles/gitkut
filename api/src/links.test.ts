import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { normalizeLink } from "./links.js";
import { createApp } from "./app";
import { configFromRecord, type WorkerBindings } from "./config";
import { getGitkutUserId, syncGitHubUserWithD1 } from "./database";
import type { RepoCacheStore } from "./publicRepos";
import { createSession } from "./sessions";
import { createTestDatabase, type TestDatabase } from "./testing/d1";

const IDS = { teles: 1, mona: 2, hubot: 3 };

type Person = keyof typeof IDS;

let database: TestDatabase;
let sessions: Record<Person, string>;

beforeAll(async () => {
  database = await createTestDatabase();
});

afterAll(async () => {
  await database.dispose();
});

async function signIn(person: Person): Promise<string> {
  await syncGitHubUserWithD1(database.db, {
    id: IDS[person],
    login: person,
    name: person,
    avatar_url: `https://avatars.githubusercontent.com/u/${IDS[person]}`,
    html_url: `https://github.com/${person}`,
    bio: null,
    location: null,
    followers: 0,
    following: 0,
    public_repos: 0,
    created_at: "2011-05-04T19:38:47Z",
  });

  return createSession(database.db, getGitkutUserId(IDS[person]));
}

beforeEach(async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  await database.reset();
  sessions = {
    teles: await signIn("teles"),
    mona: await signIn("mona"),
    hubot: await signIn("hubot"),
  };
});

function call(
  who: Person | null,
  method: string,
  path: string,
  body?: unknown,
  options: { env?: Partial<WorkerBindings>; repoCache?: RepoCacheStore } = {},
) {
  const env: WorkerBindings = {
    DB: database.db,
    FRONTEND_URL: "https://gitkut.com",
    MODERATOR_GITHUB_IDS: String(IDS.hubot),
    ...options.env,
  };

  return createApp(configFromRecord(env), {
    repoCache: options.repoCache ?? null,
  }).request(
    `https://api.gitkut.com${path}`,
    {
      method,
      headers: {
        origin: "https://gitkut.com",
        "content-type": "application/json",
        ...(who ? { cookie: `gitkut_session=${sessions[who]}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
    env,
  );
}

async function befriend(one: Person, other: Person) {
  await call(one, "POST", `/api/profiles/${other}/friendship`);
  await call(other, "POST", `/api/profiles/${one}/friendship`);
}

describe("normalizeLink", () => {
  it.each([
    ["dev.to/teles", "https://dev.to/teles"],
    ["http://teles.dev.br", "https://teles.dev.br/"],
    [" https://codepen.io/teles ", "https://codepen.io/teles"],
    // A lookalike shows its real name.
    ["https://lіnkedin.com/in/x", "https://xn--lnkedin-rog.com/in/x"],
  ])("takes %j as %j", (value, link) => {
    expect(normalizeLink(value)).toBe(link);
  });

  it.each([
    "",
    "teles",
    "teles@example.com",
    "https://linkedin.com@evil.example/in/teles",
    "javascript:alert(1)",
    "data:text/html,hi",
    "ftp://example.com",
    "https://localhost/x",
    "https://127.0.0.1/x",
    "https://[::1]/x",
    "https://example.com:8443/",
    `https://example.com/${"a".repeat(200)}`,
    7,
    null,
  ])("refuses %j", (value) => {
    expect(normalizeLink(value)).toBeNull();
  });
});

describe("the links of a page", () => {
  const draft = {
    displayName: "",
    bio: "",
    mood: "",
    currentlyHackingOn: "",
    featuredRepoIds: [],
  };
  const save = (links?: unknown) =>
    call("teles", "POST", "/api/profile", { ...draft, links });

  async function shown() {
    const response = await call(null, "GET", "/api/profiles/teles");

    return ((await response.json()) as { profile: { links: string[] } }).profile.links;
  }

  it("start empty, and show in the order they were saved", async () => {
    expect(await shown()).toEqual([]);
    expect((await save(["dev.to/teles", "https://teles.dev.br"])).status).toBe(200);
    expect(await shown()).toEqual(["https://dev.to/teles", "https://teles.dev.br/"]);

    const file = await (await call("teles", "GET", "/api/account/export")).text();

    expect(file).toContain("dev.to/teles");
  });

  it("stay when the request says nothing about them, and go when it is empty", async () => {
    await save(["dev.to/teles"]);
    await save();
    expect(await shown()).toHaveLength(1);
    await save([]);
    expect(await shown()).toEqual([]);
  });

  it("are refused as a whole when one is not valid, repeated or too many", async () => {
    await save(["dev.to/teles"]);

    for (const links of [
      "dev.to/x",
      ["dev.to/x", "javascript:alert(1)"],
      ["dev.to/x", "https://dev.to/x"],
      Array.from({ length: 7 }, (_, index) => `dev.to/${index}`),
    ]) {
      const response = await save(links);

      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ code: "invalid_links" });
    }

    expect(await shown()).toEqual(["https://dev.to/teles"]);
  });

  describe("suggestions", () => {
    const path = "/api/profile/links/suggestions";

    afterEach(() => vi.unstubAllGlobals());

    it("come from the public GitHub profile, without what is not valid", async () => {
      vi.stubGlobal("fetch", async (input: RequestInfo | URL) =>
        String(input).endsWith("/social_accounts")
          ? Response.json([
              { provider: "generic", url: "https://dev.to/teles" },
              { provider: "generic", url: "ftp://example.com" },
            ])
          : Response.json({ blog: "http://teles.dev.br" }),
      );

      const response = await call("teles", "GET", path);

      expect(await response.json()).toEqual({
        links: ["https://teles.dev.br/", "https://dev.to/teles"],
      });
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await shown()).toEqual([]);
    });

    it("are asked of GitHub once, then offered from a copy", async () => {
      const fetchMock = vi.fn(async (input: RequestInfo | URL) =>
        String(input).endsWith("/social_accounts")
          ? Response.json([{ provider: "generic", url: "https://dev.to/teles" }])
          : Response.json({ blog: "" }),
      );
      const kept = new Map<string, string>();
      const repoCache = {
        async match(key: string) {
          const body = kept.get(key);

          return body === undefined ? undefined : new Response(body);
        },
        async put(key: string, response: Response) {
          kept.set(key, await response.text());
        },
      };

      vi.stubGlobal("fetch", fetchMock);

      for (let visit = 0; visit < 3; visit += 1) {
        const response = await call("teles", "GET", path, undefined, { repoCache });

        expect(await response.json()).toEqual({ links: ["https://dev.to/teles"] });
      }

      // One read of the profile and one of its accounts, however many visits.
      expect(fetchMock).toHaveBeenCalledTimes(2);
      // Each person has a copy of their own.
      expect(
        await (await call("mona", "GET", path, undefined, { repoCache })).json(),
      ).toEqual({ links: ["https://dev.to/teles"] });
      expect(fetchMock).toHaveBeenCalledTimes(4);
    });

    it("are not asked of GitHub by an account that has asked too much", async () => {
      const fetchMock = vi.fn(async () => Response.json([]));
      const asked: string[] = [];

      vi.stubGlobal("fetch", fetchMock);

      const response = await call("teles", "GET", path, undefined, {
        env: {
          GITHUB_LIMITER: {
            async limit({ key }) {
              asked.push(key);

              return { success: false };
            },
          },
        },
      });

      expect(await response.json()).toEqual({ links: [] });
      expect(fetchMock).not.toHaveBeenCalled();
      // Counted by account, not by address.
      expect(asked).toEqual(["github:1"]);
    });

    it("are none when GitHub fails, and only for whoever is signed in", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      vi.stubGlobal("fetch", async () => new Response("", { status: 500 }));

      expect(await (await call("teles", "GET", path)).json()).toEqual({ links: [] });
      expect((await call(null, "GET", path)).status).toBe(401);
    });
  });
});

it("never lets a browser keep testimonials", async () => {
  for (const path of [
    "/api/testimonials",
    "/api/profiles/teles/testimonial",
    "/api/profiles/teles/testimonials",
  ]) {
    const response = await call("teles", "GET", path);

    expect(response.headers.get("cache-control")).toBe("no-store");
  }
});
