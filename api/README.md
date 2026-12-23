# Gitkut API

Cloudflare Worker backend for Gitkut, built with TypeScript, Hono and Wrangler.

This is the source of truth for the Gitkut backend.

## Install

From the repository root:

```bash
pnpm install
```

Or inside this directory:

```bash
pnpm install
```

## GitHub OAuth App

Create a GitHub OAuth App:

```text
GitHub > Settings > Developer settings > OAuth Apps > New OAuth App
```

Use these local values:

```text
Homepage URL: http://localhost:5173
Authorization callback URL: http://localhost:8787/auth/github/callback
```

For the deployed Cloudflare Worker, use:

```text
Homepage URL: https://gitkut.com
Authorization callback URL: https://api.gitkut.com/auth/github/callback
```

GitHub OAuth Apps support one registered callback URL. Use separate OAuth Apps
for local development and production, or make sure the deployed Cloudflare
secrets use the Client ID and Client Secret for the app whose callback is
`https://api.gitkut.com/auth/github/callback`.

If GitHub shows "The redirect_uri is not associated with this application", the
Worker is sending a callback URL that does not match the callback registered for
that Client ID.

## Local environment

Copy the Worker local variables file:

```bash
cd api
cp .env.example .env
```

Fill in:

```env
GITHUB_CLIENT_ID="..."
GITHUB_CLIENT_SECRET="..."
GITHUB_CALLBACK_URL="http://localhost:8787/auth/github/callback"
FRONTEND_URL="http://localhost:5173"
CORS_ALLOWED_ORIGINS="http://localhost:5173,http://127.0.0.1:5173"
COOKIE_SECURE="false"
COOKIE_SAME_SITE="Lax"
```

Do not commit `.env`. This project uses `api/.env` as the only local backend
environment file, even when running through Wrangler.
`CORS_ALLOWED_ORIGINS` is a comma-separated allowlist for browser requests that
need credentials. The localhost origins are only allowed automatically while
`FRONTEND_URL` is a local address; a deployed API accepts them only when they
are listed here.

## Run locally

```bash
cd api
pnpm dev
```

Wrangler starts the Worker at `http://localhost:8787`.

Healthcheck:

```bash
curl http://localhost:8787/health
```

Expected response:

```json
{ "ok": true }
```

Start login:

```text
http://localhost:8787/auth/github
```

## Scripts

```bash
pnpm dev
pnpm test
pnpm typecheck
pnpm deploy
pnpm db:migrations:apply:local
pnpm db:migrations:apply:remote
```

From the repository root:

```bash
pnpm dev:api
pnpm typecheck:api
pnpm run deploy
pnpm deploy:api
pnpm db:migrations:local
pnpm db:migrations:remote
```

For Cloudflare Builds connected to the monorepo root, set the deploy command to
one of these:

```bash
pnpm run deploy
```

```bash
pnpm deploy:api
```

Do not use `npx wrangler deploy` from the repository root. In a pnpm workspace,
Wrangler cannot safely auto-detect which application should be deployed. Also
avoid `pnpm deploy` without `run` from the repository root, because `deploy` is
a native pnpm command there, not the project script. If the Cloudflare build
root directory is `api/`, then `pnpm deploy` is enough.

Current deployed URL:

```text
https://api.gitkut.com
```

## D1 database

This Worker is bound to a Cloudflare D1 database named `gitkut-db` through the
`DB` binding in `wrangler.jsonc`.

The first migration creates the social data model for Gitkut:

- `users`: local Gitkut user linked to GitHub.
- `profiles`: editable Gitkut profile fields.
- `featured_repos`: repositories pinned by the user.
- `scraps`: guestbook-style messages.
- `communities` and `user_communities`: community catalog and memberships.
- `badges` and `user_badges`: trophy catalog and awards.
- `profile_views_daily`: daily aggregated profile views.

The second migration adds `sessions`: one row per signed-in browser, holding
the SHA-256 hash of the session id, the user and the expiry date.

The third migration adds `profiles.scraps_seen_at`, the moment the owner last
opened their scrapbook, and an index used by the posting limits.

The fourth migration adds `friendships` (one row per pair of people, with who
asked and whether the request is pending, ignored or accepted),
`friend_request_log` (the requests sent in the last day, for the daily limit)
and `profiles.scraps_policy` (who may write on the scrapbook).

Apply migrations locally:

```bash
pnpm db:migrations:apply:local
```

Apply migrations to Cloudflare:

```bash
pnpm db:migrations:apply:remote
```

Deploying the Worker does not apply migrations. When a release adds one, apply
it to Cloudflare before the Worker that needs it goes live.

When OAuth succeeds, the callback syncs the GitHub user into `users`, creates a
default row in `profiles` if one does not exist yet, and starts a row in
`sessions`.

## Sessions

- The callback uses the GitHub access token once, to learn who signed in, and
  then drops it. The token is not stored and never reaches the browser.
- The browser gets the `gitkut_session` cookie: a random id, `httpOnly`, valid
  for 30 days. D1 keeps only the hash of that id, so a copy of the database
  cannot be replayed as a session.
- `/api/me`, `/api/profile` and `/api/repos` resolve the cookie in D1. A GitHub
  token is not accepted in its place.
- `POST /auth/logout` deletes the session row, which ends it on the server.
- Requests that change data (anything but `GET`, `HEAD` and `OPTIONS`) must
  carry an `Origin` header from the allowlist, or they are refused with 403.
  With `curl`, add `-H "Origin: http://localhost:5173"`.

## GitHub data

The GitHub fields of a user and their recent public repositories are copies:
the user in `users`, the repositories in the Workers cache. Both are renewed
when they are more than 10 minutes old, using the OAuth app's own credentials
instead of a user token. `?refresh=1` on `/api/me` and `/api/repos` lowers that
to one minute; the dashboard's Refresh button sends it.

Authenticated D1 profile endpoint:

```text
GET /api/profile
POST /api/profile
```

Public profile endpoint:

```text
GET /api/profiles/:slug
```

For example:

```text
GET /api/profiles/teles
```

This endpoint reads the public Gitkut profile from D1 and fetches recent public
repositories from GitHub by username.

Reserved profile slugs are handled in `src/slugs.ts`. Product routes such as
`api`, `auth`, `settings`, `profile`, `repos`, `communities`, `friends`,
`privacy`, and `terms` are not treated as public usernames.

## Scrapbook

Scraps are the public messages people leave on a profile.

```text
GET    /api/profiles/:slug/scraps?page=1&limit=10
POST   /api/profiles/:slug/scraps      { "message": "..." }
DELETE /api/scraps/:id
POST   /api/scrapbook/seen
```

- Reading is open to anyone, like the profile itself. The list is newest first
  and comes in pages of 10 (`limit` goes up to 20); there is no other ordering.
- Writing needs a session. The author is always the signed-in user. A message
  is plain text of 1 to 500 characters; control characters and the invisible
  characters that reorder text are removed before it is stored.
- One person can write 5 scraps a minute and 100 a day, counted across every
  scrapbook. Past that the API answers 429 with `Retry-After`.
- A scrap can be removed by its author and by the owner of the page it is on.
  Anyone else gets 404. Removed scraps stay in the table with `deleted_at` set.
- `GET /api/me` includes `newScraps`: how many scraps other people wrote on the
  user's page since `scrapsSeenAt`. `POST /api/scrapbook/seen` moves that mark
  to now; the web app calls it when the owner opens their scrapbook.
- `POST /api/scrapbook/settings { "whoCanWrite": "anyone" | "friends" }` lets
  the owner keep their scrapbook for friends. Others then get 403 with
  `code: "friends_only"`; the owner can always write. The profile and
  `/api/me` include `whoCanWrite`.

## Friends

Friendship works both ways: one person asks, the other accepts.

```text
GET    /api/profiles/:slug/friends?page=1&limit=24
GET    /api/profiles/:slug/friendship
POST   /api/profiles/:slug/friendship
DELETE /api/profiles/:slug/friendship
GET    /api/friends?page=1&limit=24
GET    /api/friends/requests
GET    /api/friends/suggestions
```

- Anyone can see someone's friends, A to Z, in pages of 24 (`limit` up to 48).
  Friends whose profile is private are left out of that list, not out of one's
  own list at `/api/friends`.
- `GET .../friendship` says where the signed-in person stands with the owner:
  `self`, `none`, `sent`, `received` or `friends` (with `since`), plus up to 9
  friends in common and their total.
- `POST .../friendship` sends a request (201), or accepts one when the other
  person asked first (200). Sending one again changes nothing.
- `DELETE .../friendship` cancels a request one sent, ends a friendship, or
  ignores a request one received. Nobody is told: whoever sent an ignored
  request keeps seeing it as sent. Asking back later still accepts it.
- One person can send 50 new requests a day; cancelled ones still count.
  Accepting a request is never limited. Past that the API answers 429 with
  `Retry-After`.
- `GET /api/me` includes `friendRequests`: requests waiting for an answer.
- Suggestions come only from GitHub: people on Gitkut whom the user follows
  there, who follow them, or both, each with its `reason` (`following`,
  `follower`, `mutual`). Friends, open requests, private profiles and people
  the user ignored are left out. The follow lists are read with the OAuth app
  credentials, 300 accounts each way at most, and kept for an hour in the
  Workers cache. When GitHub fails and there is no copy, the answer has
  `unavailable: true`. `followingNotOnGitkut` counts the accounts the user
  follows that have no Gitkut account yet.

## Production variables

Configure these in Cloudflare:

```text
GITHUB_CLIENT_ID
GITHUB_CLIENT_SECRET
GITHUB_CALLBACK_URL
FRONTEND_URL
CORS_ALLOWED_ORIGINS
COOKIE_SECURE=true
COOKIE_SAME_SITE=Lax
```

Use Wrangler secrets for sensitive values:

```bash
cd api
pnpm wrangler secret put GITHUB_CLIENT_ID
pnpm wrangler secret put GITHUB_CLIENT_SECRET
```

Set public vars in `wrangler.jsonc` or in the Cloudflare dashboard:

```text
GITHUB_CALLBACK_URL=https://api.gitkut.com/auth/github/callback
FRONTEND_URL=https://gitkut.com
CORS_ALLOWED_ORIGINS=https://gitkut.com,https://www.gitkut.com
COOKIE_SECURE=true
COOKIE_SAME_SITE=Lax
```

## Security notes

- `GITHUB_CLIENT_SECRET` stays in the Worker.
- The frontend never receives the GitHub client secret.
- The GitHub access token is used once during sign-in and is not stored, sent
  to the browser or logged.
- The session id lives in an `httpOnly` cookie, never in `localStorage`, and
  only its hash is stored in D1.
- The OAuth scope is `read:user`; private repository access is not requested.
- State-changing requests are refused unless their `Origin` is in the allowlist.
- CORS uses an explicit origin allowlist and keeps credentials enabled only for
  the configured frontend origins.
