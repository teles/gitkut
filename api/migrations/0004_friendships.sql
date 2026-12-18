-- One row per pair of people who have something going on between them. The
-- pair is stored in a fixed order (user_low < user_high), so the same two
-- people can never have two rows.
CREATE TABLE IF NOT EXISTS friendships (
  user_low TEXT NOT NULL,
  user_high TEXT NOT NULL,
  -- Who asked. While the request is open, the other one decides.
  requester_user_id TEXT NOT NULL,
  -- pending: waiting for an answer. ignored: the other person ignored it; the
  -- one who asked is not told and keeps seeing the request as sent.
  -- accepted: they are friends.
  status TEXT NOT NULL CHECK (status IN ('pending', 'ignored', 'accepted')),
  created_at TEXT NOT NULL,
  accepted_at TEXT,
  PRIMARY KEY (user_low, user_high),
  CHECK (user_low < user_high),
  CHECK (requester_user_id IN (user_low, user_high)),
  FOREIGN KEY (user_low) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (user_high) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (requester_user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- The primary key already finds the rows where someone is user_low.
CREATE INDEX IF NOT EXISTS idx_friendships_high ON friendships (user_high, status);

-- Every friend request sent, kept for a day, so the daily limit still counts
-- requests that were later cancelled.
CREATE TABLE IF NOT EXISTS friend_request_log (
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_friend_request_log_user
  ON friend_request_log (user_id, created_at);

-- Who may write on the owner's scrapbook: 'anyone' signed in, or only 'friends'.
ALTER TABLE profiles ADD COLUMN scraps_policy TEXT NOT NULL DEFAULT 'anyone';
