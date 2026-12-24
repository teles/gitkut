-- What a friend wrote about someone, as on Orkut: it shows on their page only
-- after they accept it. One from each friend. It hangs from the friendship, so
-- it goes away with it, however the friendship ends.
CREATE TABLE testimonials (
  id TEXT PRIMARY KEY,
  user_low TEXT NOT NULL,
  user_high TEXT NOT NULL,
  from_user_id TEXT NOT NULL,
  to_user_id TEXT NOT NULL,
  message TEXT NOT NULL,
  -- waiting: only the two of them can read it. declined: the author is not told
  -- and keeps seeing it as waiting. accepted: on the page, for everyone.
  status TEXT NOT NULL CHECK (status IN ('waiting', 'declined', 'accepted')),
  -- When this text was written. Accepting names it, so a text changed in the
  -- meantime is never accepted unread.
  written_at TEXT NOT NULL,
  accepted_at TEXT,
  UNIQUE (to_user_id, from_user_id),
  CHECK (
    (from_user_id = user_low AND to_user_id = user_high)
    OR (from_user_id = user_high AND to_user_id = user_low)
  ),
  FOREIGN KEY (user_low, user_high)
    REFERENCES friendships(user_low, user_high) ON DELETE CASCADE
);

CREATE INDEX idx_testimonials_friendship ON testimonials (user_low, user_high);
CREATE INDEX idx_testimonials_from ON testimonials (from_user_id);

-- Testimonials people reported, for a moderator to look at.
CREATE TABLE testimonial_reports (
  id TEXT PRIMARY KEY,
  -- Not a foreign key on purpose: ending the friendship deletes the testimonial,
  -- and must not be a way to make the report disappear.
  testimonial_id TEXT NOT NULL,
  author_user_id TEXT NOT NULL,
  page_user_id TEXT NOT NULL,
  -- Null once the person who reported has deleted their account.
  reporter_user_id TEXT,
  reason TEXT NOT NULL CHECK (reason IN ('spam', 'abuse', 'other')),
  message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  resolved_at TEXT,
  UNIQUE (testimonial_id, reporter_user_id, message),
  FOREIGN KEY (author_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (page_user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (reporter_user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_testimonial_reports_open ON testimonial_reports (resolved_at, created_at);
CREATE INDEX idx_testimonial_reports_reporter
  ON testimonial_reports (reporter_user_id, created_at);
