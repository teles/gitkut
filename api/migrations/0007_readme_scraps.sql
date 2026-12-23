-- When the owner of a page chose to show this scrap on the card in their GitHub
-- README. Null for every scrap nobody chose, which is how they all start.
ALTER TABLE scraps ADD COLUMN readme_at TEXT;
