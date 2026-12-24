-- Where else to find the owner of a page: up to 6 https addresses, in the order
-- they chose, as a JSON list. They are only ever read and saved together.
ALTER TABLE profiles ADD COLUMN links TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(links));
