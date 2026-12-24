import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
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
  vi.spyOn(console, "warn").mockImplementation(() => {});
  await database.reset();
  sessions = {
    teles: await signIn("teles"),
    mona: await signIn("mona"),
    hubot: await signIn("hubot"),
  };
});

function call(who: Person | null, method: string, path: string, body?: unknown) {
  const env: WorkerBindings = {
    DB: database.db,
    FRONTEND_URL: "https://gitkut.com",
    MODERATOR_GITHUB_IDS: String(IDS.hubot),
  };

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

type Testimonial = {
  id: string;
  message: string;
  writtenAt: string;
  accepted: boolean;
  person: { username: string };
};
type Own = Record<"waiting" | "shown" | "written", Testimonial[]>;

const write = (from: Person | null, to: Person, message: unknown = "Good people.") =>
  call(from, "POST", `/api/profiles/${to}/testimonial`, { message });

async function own(person: Person): Promise<Own> {
  return (await call(person, "GET", "/api/testimonials")).json();
}

async function shownOn(person: Person, viewer: Person | null = null) {
  const response = await call(viewer, "GET", `/api/profiles/${person}/testimonials`);
  const page = (await response.json()) as {
    testimonials: Testimonial[];
    total: number;
  };

  expect(page.total).toBe(page.testimonials.length);

  return page.testimonials.map(({ message }) => message);
}

async function firstWaiting(person: Person): Promise<Testimonial> {
  const [testimonial] = (await own(person)).waiting;

  if (!testimonial) {
    throw new Error("Nothing is waiting.");
  }

  return testimonial;
}

const accept = (who: Person, { id, writtenAt }: Testimonial) =>
  call(who, "POST", `/api/testimonials/${id}/accept`, { writtenAt });

const decline = (who: Person, { id }: Testimonial) =>
  call(who, "POST", `/api/testimonials/${id}/decline`);

const report = (who: Person, { id }: Testimonial, reason: unknown = "abuse") =>
  call(who, "POST", `/api/testimonials/${id}/report`, { reason });

/** Makes every decline old enough for a new text to be read again. */
function pauseIsOver() {
  return database.db
    .prepare("UPDATE refusals SET created_at = '2020-01-01T00:00:00.000Z'")
    .run();
}

async function rows(table: string) {
  const row = await database.db
    .prepare(`SELECT COUNT(*) AS total FROM ${table}`)
    .first<{ total: number }>();

  return row?.total;
}

describe("testimonials", () => {
  beforeEach(() => befriend("mona", "teles"));

  it("shows on the page only after the owner accepts", async () => {
    expect((await write("mona", "teles")).status).toBe(201);
    expect(await shownOn("teles")).toEqual([]);
    expect(await shownOn("teles", "mona")).toEqual([]);

    const me = (await (await call("teles", "GET", "/api/me")).json()) as {
      newTestimonials: number;
    };
    const waiting = await firstWaiting("teles");

    expect(me.newTestimonials).toBe(1);
    expect(waiting).toMatchObject({ accepted: false, person: { username: "mona" } });
    expect((await accept("teles", waiting)).status).toBe(200);
    expect(await shownOn("teles")).toEqual(["Good people."]);
    expect((await own("teles")).shown).toHaveLength(1);
    expect((await own("mona")).written).toMatchObject([
      { accepted: true, person: { username: "teles" } },
    ]);
  });

  it("is only for friends, and not about oneself", async () => {
    expect((await write(null, "teles")).status).toBe(401);
    expect((await write("hubot", "teles")).status).toBe(403);
    expect((await write("teles", "teles")).status).toBe(403);
    expect(await rows("testimonials")).toBe(0);
  });

  it("refuses texts that are empty or too long", async () => {
    for (const message of ["", "  ", 7, "a".repeat(1001)]) {
      expect((await write("mona", "teles", message)).status).toBe(400);
    }

    expect((await write("mona", "teles", "a".repeat(1000))).status).toBe(201);
  });

  it("asks for a new yes when the text changes", async () => {
    await write("mona", "teles", "First");
    await accept("teles", await firstWaiting("teles"));
    await write("mona", "teles", "Second");

    expect(await shownOn("teles")).toEqual([]);
    expect(await rows("testimonials")).toBe(1);
    expect(await firstWaiting("teles")).toMatchObject({ message: "Second" });
  });

  it("never accepts a text the owner has not read", async () => {
    await write("mona", "teles", "Kind words");

    const read = await firstWaiting("teles");

    await new Promise((resolve) => setTimeout(resolve, 5));
    await write("mona", "teles", "Something else");

    const response = await accept("teles", read);

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "changed" });
    expect(await shownOn("teles")).toEqual([]);
  });

  it("does not tell the author that it was declined", async () => {
    await write("mona", "teles");

    const before = (await own("mona")).written;

    expect((await decline("teles", await firstWaiting("teles"))).status).toBe(200);
    expect((await own("teles")).waiting).toEqual([]);
    expect((await own("mona")).written).toEqual(before);

    const file = await (await call("mona", "GET", "/api/account/export")).text();

    expect(file).toContain('"status": "waiting"');
    expect(file).not.toContain("declined");
  });

  it("keeps a declined one declined, however it is rewritten or sent again", async () => {
    await write("mona", "teles", "First");
    await decline("teles", await firstWaiting("teles"));

    expect((await write("mona", "teles", "Second")).status).toBe(201);
    expect((await own("teles")).waiting).toEqual([]);
    // To its author nothing changed: it waits.
    expect((await own("mona")).written).toMatchObject([
      { message: "Second", accepted: false },
    ]);

    const [written] = (await own("mona")).written;

    await call("mona", "DELETE", `/api/testimonials/${written?.id}`);
    expect((await write("mona", "teles", "Third")).status).toBe(201);
    expect((await own("teles")).waiting).toEqual([]);
    expect(await shownOn("teles")).toEqual([]);

    // A month later a new text is read again.
    await pauseIsOver();
    await write("mona", "teles", "Fourth");
    expect((await own("teles")).waiting).toMatchObject([{ message: "Fourth" }]);
  });

  it("tells only the one who declined that they did", async () => {
    await write("mona", "teles");
    await decline("teles", await firstWaiting("teles"));

    const file = async (who: Person) =>
      (await (await call(who, "GET", "/api/account/export")).json()) as {
        refused: unknown[];
      };

    expect((await file("teles")).refused).toMatchObject([
      { kind: "testimonial", username: "mona" },
    ]);
    expect((await file("mona")).refused).toEqual([]);
  });

  it("can be taken off the page by the owner and deleted by the author", async () => {
    await write("mona", "teles");

    const testimonial = await firstWaiting("teles");

    await accept("teles", testimonial);
    expect((await decline("teles", testimonial)).status).toBe(200);
    expect(await shownOn("teles")).toEqual([]);

    const path = `/api/testimonials/${testimonial.id}`;

    expect((await call("teles", "DELETE", path)).status).toBe(404);
    expect((await call("mona", "DELETE", path)).status).toBe(200);
    expect(await rows("testimonials")).toBe(0);
  });

  it("lets nobody else decide", async () => {
    await write("mona", "teles");

    const testimonial = await firstWaiting("teles");

    for (const person of ["mona", "hubot"] as const) {
      expect((await accept(person, testimonial)).status).toBe(404);
      expect((await decline(person, testimonial)).status).toBe(404);
    }

    // Someone else cannot even learn that it exists.
    expect((await report("hubot", testimonial)).status).toBe(404);
    expect(await firstWaiting("teles")).toEqual(testimonial);
  });

  it("goes away with the friendship", async () => {
    await write("mona", "teles");
    await write("teles", "mona");
    await accept("teles", await firstWaiting("teles"));
    await call("teles", "DELETE", "/api/profiles/mona/friendship");

    expect(await rows("testimonials")).toBe(0);
  });

  it("goes away with a block and with the account", async () => {
    await write("mona", "teles");
    await call("teles", "POST", "/api/blocks/mona");
    expect(await rows("testimonials")).toBe(0);

    await befriend("hubot", "teles");
    await write("hubot", "teles");
    await call("hubot", "DELETE", "/api/account", { confirm: "hubot" });
    expect(await rows("testimonials")).toBe(0);
  });

  it("hands back what was written and the last scrap between the two", async () => {
    const path = "/api/profiles/teles/testimonial";

    expect(await (await call("mona", "GET", path)).json()).toEqual({
      testimonial: null,
      lastScrap: null,
    });

    await write("mona", "teles", "Draft");
    await call("teles", "POST", "/api/profiles/mona/scraps", { message: "Coffee?" });
    await call("hubot", "POST", "/api/profiles/teles/scraps", { message: "Not this" });

    expect(await (await call("mona", "GET", path)).json()).toMatchObject({
      testimonial: { message: "Draft", accepted: false },
      lastScrap: { message: "Coffee?", authorName: "teles" },
    });
    expect((await call(null, "GET", path)).status).toBe(401);
  });

  describe("reports", () => {
    const pending = async () =>
      (
        (await (await call("hubot", "GET", "/api/moderation/reports")).json()) as {
          testimonials: { testimonialId: string; deleted: boolean; reports: number }[];
        }
      ).testimonials;

    it("leaves the page when the owner reports it, and a moderator can remove it", async () => {
      await write("mona", "teles", "Awful");

      const testimonial = await firstWaiting("teles");

      expect((await report("teles", testimonial, "nope")).status).toBe(400);
      expect((await report("mona", testimonial)).status).toBe(400);
      expect((await report("teles", testimonial)).status).toBe(201);
      expect((await own("teles")).waiting).toEqual([]);
      expect(await pending()).toMatchObject([
        { testimonialId: testimonial.id, message: "Awful", deleted: false, reports: 1 },
      ]);

      const path = `/api/moderation/testimonials/${testimonial.id}`;

      expect((await call("teles", "POST", path, { action: "remove" })).status).toBe(
        404,
      );
      expect((await call("hubot", "POST", path, { action: "remove" })).status).toBe(
        200,
      );
      expect((await call("hubot", "POST", path, { action: "remove" })).status).toBe(
        404,
      );
      expect(await rows("testimonials")).toBe(0);
      expect(await pending()).toEqual([]);
    });

    it("hides it from a visitor who reports it, and only from them", async () => {
      await write("mona", "teles");

      const testimonial = await firstWaiting("teles");

      await accept("teles", testimonial);
      await report("hubot", testimonial);

      expect(await shownOn("teles", "hubot")).toEqual([]);
      expect(await shownOn("teles")).toHaveLength(1);
    });

    it("keeps only a fingerprint of the text once a moderator has decided", async () => {
      await write("mona", "teles", "Awful words");
      await accept("teles", await firstWaiting("teles"));

      const [testimonial] = (await own("teles")).shown;

      if (!testimonial) {
        throw new Error("Nothing is shown.");
      }

      await report("hubot", testimonial);
      await call("hubot", "POST", `/api/moderation/testimonials/${testimonial.id}`, {
        action: "keep",
      });

      const kept = await database.db
        .prepare("SELECT message FROM testimonial_reports")
        .first<{ message: string }>();

      expect(kept?.message).toMatch(/^sha256:[0-9a-f]{64}$/);
      expect(await shownOn("teles")).toEqual(["Awful words"]);

      // The same person cannot send the same text to the moderators again, and
      // is answered as if they had.
      expect((await report("hubot", testimonial)).status).toBe(201);
      expect(await pending()).toEqual([]);
      expect(await rows("testimonial_reports")).toBe(1);

      const file = await (await call("hubot", "GET", "/api/account/export")).text();

      expect(file).not.toContain("Awful words");
      expect(JSON.parse(file)).toMatchObject({
        testimonialReportsMade: [{ reason: "abuse" }],
      });
    });

    it("stays open after the friendship ends, or the text changes", async () => {
      await write("mona", "teles", "Awful");
      await report("teles", await firstWaiting("teles"));
      // Reporting declines it; another text only reaches Teles after the pause.
      await pauseIsOver();
      await write("mona", "teles", "Sorry");

      const [first] = await pending();

      expect(first?.deleted).toBe(true);

      // Nobody complained about the new text, so it is not removed.
      await call(
        "hubot",
        "POST",
        `/api/moderation/testimonials/${first?.testimonialId}`,
        {
          action: "remove",
        },
      );
      expect(await rows("testimonials")).toBe(1);

      await report("teles", await firstWaiting("teles"));
      await call("teles", "DELETE", "/api/profiles/mona/friendship");
      expect(await pending()).toMatchObject([{ message: "Sorry", deleted: true }]);
    });
  });
});
