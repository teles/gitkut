-- A quiet no has to outlast the thing it was said to. Without this, cancelling
-- an ignored request and asking again, or deleting a declined testimonial and
-- writing another, would undo it.
CREATE TABLE refusals (
  kind TEXT NOT NULL CHECK (kind IN ('friend_request', 'testimonial')),
  -- Who said no.
  user_id TEXT NOT NULL,
  -- To whom. They are never told.
  refused_user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (kind, user_id, refused_user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (refused_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_refusals_refused ON refusals (refused_user_id);

-- The requests and testimonials that were already refused.
INSERT INTO refusals (kind, user_id, refused_user_id, created_at)
SELECT
  'friend_request',
  CASE WHEN requester_user_id = user_low THEN user_high ELSE user_low END,
  requester_user_id,
  created_at
FROM friendships
WHERE status = 'ignored';

INSERT INTO refusals (kind, user_id, refused_user_id, created_at)
SELECT 'testimonial', to_user_id, from_user_id, written_at
FROM testimonials
WHERE status = 'declined';

-- A report needs the text only until someone has looked at it.
UPDATE scrap_reports SET message = '' WHERE resolved_at IS NOT NULL;

UPDATE testimonial_reports SET message = 'erased:' || id WHERE resolved_at IS NOT NULL;
