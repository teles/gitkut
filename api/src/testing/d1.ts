import { getPlatformProxy } from "wrangler";
import initialMigration from "../../migrations/0001_initial_gitkut_social_graph.sql?raw";
import sessionsMigration from "../../migrations/0002_sessions.sql?raw";
import scrapbookMigration from "../../migrations/0003_scrapbook.sql?raw";
import friendshipsMigration from "../../migrations/0004_friendships.sql?raw";
import profileLocaleMigration from "../../migrations/0005_profile_locale.sql?raw";
import safetyMigration from "../../migrations/0006_safety.sql?raw";
import readmeScrapsMigration from "../../migrations/0007_readme_scraps.sql?raw";
import invitesMigration from "../../migrations/0008_invites.sql?raw";
import storeLessMigration from "../../migrations/0009_store_less.sql?raw";
import complimentsMigration from "../../migrations/0010_compliments.sql?raw";
import scrapRepliesMigration from "../../migrations/0011_scrap_replies.sql?raw";
import showReadmeMigration from "../../migrations/0012_show_readme.sql?raw";
import testimonialsMigration from "../../migrations/0013_testimonials.sql?raw";
import profileLinksMigration from "../../migrations/0014_profile_links.sql?raw";
import quietRefusalsMigration from "../../migrations/0015_quiet_refusals.sql?raw";
import newsMigration from "../../migrations/0016_news.sql?raw";

// Every migration, in order. Add new files here so tests run on the same
// schema production has.
const MIGRATIONS = [
  initialMigration,
  sessionsMigration,
  scrapbookMigration,
  friendshipsMigration,
  profileLocaleMigration,
  safetyMigration,
  readmeScrapsMigration,
  invitesMigration,
  storeLessMigration,
  complimentsMigration,
  scrapRepliesMigration,
  showReadmeMigration,
  testimonialsMigration,
  profileLinksMigration,
  quietRefusalsMigration,
  newsMigration,
];

export type TestDatabase = {
  db: D1Database;
  /** Empties the tables the API writes to. */
  reset(): Promise<void>;
  dispose(): Promise<void>;
};

/**
 * Starts a real, in-memory D1 database (the same SQLite engine the Worker
 * talks to) with every migration applied, so tests exercise the actual SQL.
 */
export async function createTestDatabase(): Promise<TestDatabase> {
  const proxy = await getPlatformProxy<{ DB: D1Database }>({ persist: false });
  const db = proxy.env.DB;

  for (const statement of splitStatements(MIGRATIONS.join("\n"))) {
    await db.prepare(statement).run();
  }

  return {
    db,
    async reset() {
      await db.batch([
        db.prepare("DELETE FROM testimonial_reports"),
        db.prepare("DELETE FROM scrap_reports"),
        db.prepare("DELETE FROM blocks"),
        db.prepare("DELETE FROM sessions"),
        db.prepare("DELETE FROM friend_request_log"),
        db.prepare("DELETE FROM refusals"),
        db.prepare("DELETE FROM news_reports"),
        db.prepare("DELETE FROM news"),
        db.prepare("DELETE FROM friendships"),
        db.prepare("DELETE FROM scraps"),
        db.prepare("DELETE FROM profiles"),
        db.prepare("DELETE FROM users"),
      ]);
    },
    dispose: () => proxy.dispose(),
  };
}

function splitStatements(sql: string): string[] {
  return sql
    .replace(/^\s*--.*$/gm, "")
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);
}
