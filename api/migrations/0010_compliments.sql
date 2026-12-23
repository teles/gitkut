-- What a friend thinks of someone, as on Orkut: from one to three icons for each
-- quality, or zero for none. It hangs from the friendship, so it goes away with
-- it, however the friendship ends: removed, blocked or an account deleted.
CREATE TABLE compliments (
  user_low TEXT NOT NULL,
  user_high TEXT NOT NULL,
  from_user_id TEXT NOT NULL,
  to_user_id TEXT NOT NULL,
  trusty INTEGER NOT NULL DEFAULT 0 CHECK (trusty BETWEEN 0 AND 3),
  cool INTEGER NOT NULL DEFAULT 0 CHECK (cool BETWEEN 0 AND 3),
  sexy INTEGER NOT NULL DEFAULT 0 CHECK (sexy BETWEEN 0 AND 3),
  PRIMARY KEY (to_user_id, from_user_id),
  CHECK (
    (from_user_id = user_low AND to_user_id = user_high)
    OR (from_user_id = user_high AND to_user_id = user_low)
  ),
  FOREIGN KEY (user_low, user_high)
    REFERENCES friendships(user_low, user_high) ON DELETE CASCADE
);

CREATE INDEX idx_compliments_friendship ON compliments (user_low, user_high);
