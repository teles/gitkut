-- Gitkut never showed or used these. Apply this one AFTER the API that stopped
-- writing them is live: the version before it still names these columns.
ALTER TABLE users DROP COLUMN company;
ALTER TABLE users DROP COLUMN blog;
ALTER TABLE users DROP COLUMN last_login_at;
