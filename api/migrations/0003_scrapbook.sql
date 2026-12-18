-- When the owner last opened their scrapbook. Scraps written after this moment
-- are the ones counted as new for them.
ALTER TABLE profiles ADD COLUMN scraps_seen_at TEXT;

-- The posting limits count what one author wrote recently.
CREATE INDEX IF NOT EXISTS idx_scraps_author_created
  ON scraps (author_user_id, created_at DESC);
