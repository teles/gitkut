-- What someone last told their friends about one of their repositories. One for
-- each person: a new one takes the place of the last, so nobody can fill the
-- home of their friends, and nothing old is kept.
CREATE TABLE news (
  user_id TEXT PRIMARY KEY,
  -- A new one for each text, so a report never lands on a later one.
  id TEXT NOT NULL UNIQUE,
  repo_id INTEGER NOT NULL,
  repo_name TEXT NOT NULL,
  repo_url TEXT NOT NULL,
  -- The site of the project, when GitHub has one.
  site_url TEXT,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- News people reported, for a moderator to look at.
CREATE TABLE news_reports (
  id TEXT PRIMARY KEY,
  -- Not a foreign key on purpose: deleting the news, or telling something else,
  -- must not be a way to make the report disappear.
  news_id TEXT NOT NULL,
  author_user_id TEXT NOT NULL,
  -- Null once the person who reported has deleted their account.
  reporter_user_id TEXT,
  reason TEXT NOT NULL CHECK (reason IN ('spam', 'abuse', 'other')),
  -- The text and where it leads. Erased once a moderator decides.
  message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  resolved_at TEXT,
  UNIQUE (news_id, reporter_user_id),
  FOREIGN KEY (author_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (reporter_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_news_reports_open ON news_reports (resolved_at, created_at);
CREATE INDEX idx_news_reports_reporter ON news_reports (reporter_user_id, created_at);
