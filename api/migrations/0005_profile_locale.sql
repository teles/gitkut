-- The language someone uses Gitkut in. The image shown when their page is
-- shared is drawn in it, because the apps that ask for that image do not say
-- who will look at it. Null until their next visit.
ALTER TABLE profiles ADD COLUMN locale TEXT CHECK (locale IN ('en', 'pt-BR'));
