import { averageCompliments } from "./compliments.js";

/**
 * Deletes someone's account: their profile, sessions, friendships, the scraps
 * on their page and the ones they wrote on other pages. Only the blocks other
 * people made against them remain, as a bare id.
 */
export async function deleteAccount(db: D1Database, userId: string): Promise<void> {
  await db.batch([
    // The database would keep these, without an author.
    db.prepare("DELETE FROM scraps WHERE author_user_id = ?1").bind(userId),
    // Everything else about the person refers to this row and goes with it.
    db.prepare("DELETE FROM users WHERE id = ?1").bind(userId),
  ]);
}

/**
 * Everything Gitkut keeps about a person, for them to take along. What others
 * did about them and they are not told, such as blocks, reports and ignored
 * requests, is left out.
 */
export async function exportAccount(db: D1Database, userId: string) {
  const all = async (sql: string) =>
    (await db.prepare(sql).bind(userId).all<Record<string, unknown>>()).results;

  const [
    [github],
    [page],
    featuredRepos,
    scrapsReceived,
    scrapsWritten,
    friendships,
    invites,
    blocked,
    reportsMade,
    sessions,
    complimentsGiven,
    complimentsReceived,
    testimonialsWritten,
    testimonialsReceived,
    testimonialReportsMade,
  ] = await Promise.all([
    all(`SELECT github_id, username, name, avatar_url, github_url, bio, location,
        public_repos, followers, following, github_created_at, created_at, updated_at
      FROM users WHERE id = ?1`),
    all(`SELECT slug, display_name, gitkut_bio, mood, currently_hacking_on, links, theme,
        is_public, scraps_policy, show_readme, scraps_seen_at, locale, created_at, updated_at
      FROM profiles WHERE user_id = ?1`),
    all(`SELECT repo_id, repo_name, repo_url, position
      FROM featured_repos WHERE user_id = ?1 ORDER BY position`),
    all(`SELECT author_username AS "from", message, created_at, readme_at,
        (SELECT message FROM scraps AS originals
          WHERE originals.id = scraps.reply_to_scrap_id
            AND originals.deleted_at IS NULL) AS in_reply_to
      FROM scraps WHERE profile_user_id = ?1 AND deleted_at IS NULL
      ORDER BY created_at`),
    all(`SELECT users.username AS "to", scraps.message, scraps.created_at,
        (SELECT message FROM scraps AS originals
          WHERE originals.id = scraps.reply_to_scrap_id
            AND originals.deleted_at IS NULL) AS in_reply_to
      FROM scraps INNER JOIN users ON users.id = scraps.profile_user_id
      WHERE scraps.author_user_id = ?1 AND scraps.deleted_at IS NULL
      ORDER BY scraps.created_at`),
    all(`SELECT users.username,
        CASE
          WHEN friendships.status = 'accepted' THEN 'friends'
          WHEN friendships.requester_user_id = ?1 THEN 'request_sent'
          WHEN friendships.status = 'ignored' THEN 'request_ignored'
          ELSE 'request_received'
        END AS status,
        friendships.created_at, friendships.accepted_at
      FROM friendships INNER JOIN users ON users.id =
        CASE WHEN friendships.user_low = ?1
          THEN friendships.user_high ELSE friendships.user_low END
      WHERE ?1 IN (friendships.user_low, friendships.user_high)
      ORDER BY users.username`),
    all(`SELECT invitee_username AS username, created_at
      FROM invites WHERE inviter_user_id = ?1 ORDER BY created_at`),
    all(`SELECT users.username, blocks.created_at
      FROM blocks LEFT JOIN users ON users.id = blocks.blocked_user_id
      WHERE blocks.blocker_user_id = ?1 ORDER BY blocks.created_at`),
    all(`SELECT reason, message, created_at
      FROM scrap_reports WHERE reporter_user_id = ?1 ORDER BY created_at`),
    all(`SELECT created_at, expires_at
      FROM sessions WHERE user_id = ?1 ORDER BY created_at`),
    all(`SELECT users.username AS "to", trusty, cool, sexy
      FROM compliments INNER JOIN users ON users.id = compliments.to_user_id
      WHERE compliments.from_user_id = ?1 ORDER BY users.username`),
    // As their page shows it: who gave what is told to nobody.
    averageCompliments(db, userId),
    // A declined one reads as waiting: its author is not told.
    all(`SELECT users.username AS "to", message, written_at,
        CASE WHEN status = 'accepted' THEN 'on_the_page' ELSE 'waiting' END AS status
      FROM testimonials INNER JOIN users ON users.id = testimonials.to_user_id
      WHERE testimonials.from_user_id = ?1 ORDER BY written_at`),
    all(`SELECT users.username AS "from", message, written_at, status, accepted_at
      FROM testimonials INNER JOIN users ON users.id = testimonials.from_user_id
      WHERE testimonials.to_user_id = ?1 ORDER BY written_at`),
    all(`SELECT reason, message, created_at
      FROM testimonial_reports WHERE reporter_user_id = ?1 ORDER BY created_at`),
  ]);

  return {
    github,
    page,
    featuredRepos,
    scrapsReceived,
    scrapsWritten,
    friendships,
    invites,
    blocked,
    reportsMade,
    sessions,
    complimentsGiven,
    complimentsReceived,
    testimonialsWritten,
    testimonialsReceived,
    testimonialReportsMade,
  };
}
