import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  findGitkutProfileBySessionId,
  getGitkutUserId,
  syncGitHubUserWithD1,
} from "./database";
import type { GitHubUser } from "./github";
import {
  createSession,
  deleteSession,
  hashSessionId,
  SESSION_MAX_AGE_SECONDS,
} from "./sessions";
import { createTestDatabase, type TestDatabase } from "./testing/d1";

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date("2026-12-18T12:00:00.000Z");

const githubUser: GitHubUser = {
  id: 762639,
  login: "teles",
  name: "Teles",
  avatar_url: "https://avatars.githubusercontent.com/u/762639?v=4",
  html_url: "https://github.com/teles",
  bio: "Software Engineer",
  location: null,
  followers: 205,
  following: 100,
  public_repos: 123,
  created_at: "2011-05-04T19:38:47Z",
};

let database: TestDatabase;

beforeAll(async () => {
  database = await createTestDatabase();
});

afterAll(async () => {
  await database.dispose();
});

beforeEach(async () => {
  await database.reset();
  await syncGitHubUserWithD1(database.db, githubUser);
});

function sessionRows() {
  return database.db
    .prepare("SELECT id_hash, user_id, created_at, expires_at FROM sessions")
    .all<{ id_hash: string; user_id: string; created_at: string; expires_at: string }>()
    .then((result) => result.results);
}

describe("sessions", () => {
  it("stores only a hash of the id the browser holds", async () => {
    const sessionId = await createSession(
      database.db,
      getGitkutUserId(githubUser.id),
      NOW,
    );
    const rows = await sessionRows();

    expect(sessionId).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.id_hash).toBe(await hashSessionId(sessionId));
    expect(rows[0]?.id_hash).not.toContain(sessionId);
    expect(rows[0]?.user_id).toBe("github:762639");
  });

  it("gives every sign-in its own id", async () => {
    const userId = getGitkutUserId(githubUser.id);
    const first = await createSession(database.db, userId, NOW);
    const second = await createSession(database.db, userId, NOW);

    expect(first).not.toBe(second);
    expect(await sessionRows()).toHaveLength(2);
  });

  it("resolves a live session to the profile of its user", async () => {
    const sessionId = await createSession(
      database.db,
      getGitkutUserId(githubUser.id),
      NOW,
    );

    const profile = await findGitkutProfileBySessionId(database.db, sessionId, NOW);

    expect(profile).toMatchObject({
      userId: "github:762639",
      githubId: 762639,
      username: "teles",
      slug: "teles",
      followers: 205,
      isPublic: true,
    });
    expect(Number.isNaN(Date.parse(profile?.githubSyncedAt ?? ""))).toBe(false);
  });

  it("expires a session thirty days after the sign-in", async () => {
    const sessionId = await createSession(
      database.db,
      getGitkutUserId(githubUser.id),
      NOW,
    );
    const lastMoment = new Date(NOW.getTime() + SESSION_MAX_AGE_SECONDS * 1000 - 1000);
    const tooLate = new Date(NOW.getTime() + SESSION_MAX_AGE_SECONDS * 1000);

    expect(SESSION_MAX_AGE_SECONDS).toBe(30 * 24 * 60 * 60);
    expect(
      await findGitkutProfileBySessionId(database.db, sessionId, lastMoment),
    ).not.toBeNull();
    expect(
      await findGitkutProfileBySessionId(database.db, sessionId, tooLate),
    ).toBeNull();
  });

  it("does not resolve an id that was never issued", async () => {
    await createSession(database.db, getGitkutUserId(githubUser.id), NOW);

    expect(await findGitkutProfileBySessionId(database.db, "made-up", NOW)).toBeNull();
    expect(await findGitkutProfileBySessionId(database.db, "", NOW)).toBeNull();
  });

  it("does not accept the stored hash in place of the id", async () => {
    const sessionId = await createSession(
      database.db,
      getGitkutUserId(githubUser.id),
      NOW,
    );
    const storedHash = await hashSessionId(sessionId);

    expect(await findGitkutProfileBySessionId(database.db, storedHash, NOW)).toBeNull();
  });

  it("ends one session without touching the others", async () => {
    const userId = getGitkutUserId(githubUser.id);
    const phone = await createSession(database.db, userId, NOW);
    const laptop = await createSession(database.db, userId, NOW);

    await deleteSession(database.db, phone);

    expect(await findGitkutProfileBySessionId(database.db, phone, NOW)).toBeNull();
    expect(await findGitkutProfileBySessionId(database.db, laptop, NOW)).not.toBeNull();
  });

  it("sweeps expired sessions when a new one starts", async () => {
    const userId = getGitkutUserId(githubUser.id);
    await createSession(database.db, userId, new Date(NOW.getTime() - 31 * DAY));
    const recent = await createSession(
      database.db,
      userId,
      new Date(NOW.getTime() - DAY),
    );

    const fresh = await createSession(database.db, userId, NOW);
    const hashes = (await sessionRows()).map((row) => row.id_hash).sort();

    expect(hashes).toEqual(
      [await hashSessionId(recent), await hashSessionId(fresh)].sort(),
    );
  });

  it("refuses a session for a user that does not exist", async () => {
    await expect(createSession(database.db, "github:1", NOW)).rejects.toThrow();
    expect(await sessionRows()).toHaveLength(0);
  });

  it("drops the sessions of a user that is deleted", async () => {
    await createSession(database.db, getGitkutUserId(githubUser.id), NOW);

    await database.db
      .prepare("DELETE FROM users WHERE github_id = ?1")
      .bind(762639)
      .run();

    expect(await sessionRows()).toHaveLength(0);
  });
});

describe("syncGitHubUserWithD1", () => {
  it("updates what Gitkut shows and stores nothing else GitHub sent", async () => {
    await syncGitHubUserWithD1(database.db, {
      ...githubUser,
      followers: 300,
      company: "@acme",
      email: "someone@example.com",
      two_factor_authentication: true,
    } as GitHubUser);
    const row = await database.db
      .prepare("SELECT * FROM users WHERE github_id = ?1")
      .bind(githubUser.id)
      .first<Record<string, unknown>>();

    expect(row?.followers).toBe(300);
    expect(Object.keys(row ?? {}).sort()).toEqual([
      "avatar_url",
      "bio",
      "created_at",
      "followers",
      "following",
      "github_created_at",
      "github_id",
      "github_url",
      "id",
      "location",
      "name",
      "public_repos",
      "updated_at",
      "username",
    ]);
    expect(JSON.stringify(row)).not.toMatch(/acme|example\.com/);
  });

  it("keeps the Gitkut profile the user already has", async () => {
    await database.db
      .prepare("UPDATE profiles SET mood = 'Shipping' WHERE user_id = ?1")
      .bind("github:762639")
      .run();

    await syncGitHubUserWithD1(database.db, { ...githubUser, name: "New Name" });
    const profile = await database.db
      .prepare("SELECT mood, display_name FROM profiles WHERE user_id = ?1")
      .bind("github:762639")
      .first<{ mood: string; display_name: string }>();

    expect(profile).toEqual({ mood: "Shipping", display_name: "Teles" });
  });
});
