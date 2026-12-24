-- Whether the README of the owner's .gitkut repository shows on their page. It
-- starts on: making a public repository with that name is asking for it.
ALTER TABLE profiles ADD COLUMN show_readme INTEGER NOT NULL DEFAULT 1;
