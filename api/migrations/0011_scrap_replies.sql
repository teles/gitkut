-- Which scrap this one answers. The reply still sits on the page of whoever
-- wrote the first one; this is what lets both pages show them together.
ALTER TABLE scraps ADD COLUMN reply_to_scrap_id TEXT REFERENCES scraps(id) ON DELETE SET NULL;

CREATE INDEX idx_scraps_reply_to ON scraps (reply_to_scrap_id)
  WHERE reply_to_scrap_id IS NOT NULL;
