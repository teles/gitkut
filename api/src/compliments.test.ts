import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "./app";
import { configFromRecord, type WorkerBindings } from "./config";
import { getGitkutUserId, syncGitHubUserWithD1 } from "./database";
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
  await database.reset();
  sessions = {
    teles: await signIn("teles"),
    mona: await signIn("mona"),
    hubot: await signIn("hubot"),
  };
});

function call(who: Person | null, method: string, path: string, body?: unknown) {
  const env: WorkerBindings = { DB: database.db, FRONTEND_URL: "https://gitkut.com" };

  return createApp(configFromRecord(env), { repoCache: null }).request(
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

const give = (
  from: Person | null,
  to: Person,
  trusty: unknown,
  cool: unknown,
  sexy: unknown,
) => call(from, "POST", `/api/profiles/${to}/compliments`, { trusty, cool, sexy });

async function shownOn(person: Person) {
  const response = await call(null, "GET", `/api/profiles/${person}`);

  return ((await response.json()) as { compliments: unknown }).compliments;
}

async function givenBy(from: Person, to: Person) {
  const response = await call(from, "GET", `/api/profiles/${to}/friendship`);

  return ((await response.json()) as { compliments: unknown }).compliments;
}

async function rows() {
  const row = await database.db
    .prepare("SELECT COUNT(*) AS total FROM compliments")
    .first<{ total: number }>();

  return row?.total;
}

const NONE = { trusty: 0, cool: 0, sexy: 0 };

describe("compliments", () => {
  it("shows the average of the friends who said something", async () => {
    await befriend("mona", "teles");
    await befriend("hubot", "teles");
    expect(await shownOn("teles")).toEqual(NONE);

    const first = await give("mona", "teles", 3, 1, 0);

    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({
      given: { trusty: 3, cool: 1, sexy: 0 },
      received: { trusty: 3, cool: 1, sexy: 0 },
    });

    await give("hubot", "teles", 1, 0, 2);

    // Nobody is pulled down by a friend who left a quality empty.
    expect(await shownOn("teles")).toEqual({ trusty: 2, cool: 1, sexy: 2 });
    expect(await givenBy("mona", "teles")).toEqual({ trusty: 3, cool: 1, sexy: 0 });
    // It goes one way only.
    expect(await shownOn("mona")).toEqual(NONE);
  });

  it("can be changed and taken back", async () => {
    await befriend("mona", "teles");
    await give("mona", "teles", 3, 3, 3);
    await give("mona", "teles", 1, 0, 0);

    expect(await shownOn("teles")).toEqual({ trusty: 1, cool: 0, sexy: 0 });

    await give("mona", "teles", 0, 0, 0);

    expect(await shownOn("teles")).toEqual(NONE);
    expect(await rows()).toBe(1);
  });

  it("is only for friends", async () => {
    expect((await give(null, "teles", 1, 1, 1)).status).toBe(401);
    expect((await give("teles", "teles", 3, 3, 3)).status).toBe(403);

    await call("mona", "POST", "/api/profiles/teles/friendship");
    const pending = await give("mona", "teles", 1, 1, 1);

    expect(pending.status).toBe(403);
    expect(await pending.json()).toMatchObject({ code: "friends_only" });
    expect(await givenBy("mona", "teles")).toBeNull();
    expect(await rows()).toBe(0);
  });

  it.each([
    ["too many", 4, 0, 0],
    ["negative", -1, 0, 0],
    ["a fraction", 1.5, 0, 0],
    ["a text", "3", 0, 0],
    ["missing", undefined, 0, 0],
  ])("refuses %s", async (_name, trusty, cool, sexy) => {
    await befriend("mona", "teles");

    expect((await give("mona", "teles", trusty, cool, sexy)).status).toBe(400);
    expect(await rows()).toBe(0);
  });

  it.each([
    ["ends", () => call("teles", "DELETE", "/api/profiles/mona/friendship")],
    ["is blocked", () => call("teles", "POST", "/api/blocks/mona")],
    [
      "loses an account",
      () => call("mona", "DELETE", "/api/account", { confirm: "mona" }),
    ],
  ])("goes away when the friendship %s", async (_name, end) => {
    await befriend("mona", "teles");
    await give("mona", "teles", 2, 2, 2);
    await give("teles", "mona", 3, 3, 3);

    expect((await end()).status).toBe(200);
    expect(await shownOn("teles")).toEqual(NONE);
    expect(await rows()).toBe(0);
  });

  it("is in the file of one's own data, without saying who gave it", async () => {
    await befriend("mona", "teles");
    await give("mona", "teles", 2, 0, 3);
    await give("teles", "mona", 1, 1, 1);

    const response = await call("teles", "GET", "/api/account/export");
    const data = (await response.json()) as Record<string, unknown>;

    expect(data.complimentsReceived).toEqual({ trusty: 2, cool: 0, sexy: 3 });
    expect(data.complimentsGiven).toEqual([
      { to: "mona", trusty: 1, cool: 1, sexy: 1 },
    ]);
  });
});
