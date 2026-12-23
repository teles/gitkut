-- Who someone does not want to hear from. The blocked person is not told.
CREATE TABLE IF NOT EXISTS blocks (
  blocker_user_id TEXT NOT NULL,
  -- Not a foreign key on purpose: the block outlives a deleted account, so
  -- deleting it and signing in again is not a way around the block.
  blocked_user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (blocker_user_id, blocked_user_id),
  CHECK (blocker_user_id != blocked_user_id),
  FOREIGN KEY (blocker_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_blocks_blocked ON blocks (blocked_user_id);

-- Scraps people reported, for a moderator to look at.
CREATE TABLE IF NOT EXISTS scrap_reports (
  id TEXT PRIMARY KEY,
  scrap_id TEXT NOT NULL,
  -- Null once the person who reported has deleted their account.
  reporter_user_id TEXT,
  reason TEXT NOT NULL CHECK (reason IN ('spam', 'abuse', 'other')),
  -- What the scrap said: deleting a scrap erases its text.
  message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  resolved_at TEXT,
  UNIQUE (scrap_id, reporter_user_id),
  FOREIGN KEY (scrap_id) REFERENCES scraps(id) ON DELETE CASCADE,
  FOREIGN KEY (reporter_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_scrap_reports_open
  ON scrap_reports (resolved_at, created_at);
CREATE INDEX IF NOT EXISTS idx_scrap_reports_reporter
  ON scrap_reports (reporter_user_id, created_at);
