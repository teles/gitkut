-- People someone invited who are not on Gitkut yet. An invite is for one GitHub
-- account, by its numeric id, so its link is worth nothing to anyone else. It is
-- gone once that person signs in for the first time.
CREATE TABLE invites (
  inviter_user_id TEXT NOT NULL,
  invitee_github_id INTEGER NOT NULL,
  -- As they were on GitHub when invited, to show the inviter.
  invitee_username TEXT NOT NULL,
  invitee_name TEXT,
  invitee_avatar_url TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (inviter_user_id, invitee_github_id),
  FOREIGN KEY (inviter_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_invites_invitee ON invites (invitee_github_id);
