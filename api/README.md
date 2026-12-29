# Gitkut API

Cloudflare Worker backend for Gitkut, built with TypeScript, Hono and Wrangler.

This is the source of truth for the Gitkut backend.

Setting it up is in [docs/development.md](../docs/development.md), publishing it in
[docs/deploy.md](../docs/deploy.md), and the database and code layout in
[docs/architecture.md](../docs/architecture.md).

## Routes

"You" is the signed-in person. Routes marked with 🔒 need a session.

| Route                                                                  | What it does                                                                 |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `GET /health`                                                          | Answers `{ "ok": true }`                                                     |
| `GET /auth/github`                                                     | Starts the sign-in. `?invite=<slug>` remembers who invited                   |
| `GET /auth/github/callback`                                            | Finishes it and starts a session                                             |
| `POST /auth/logout`                                                    | Ends the session                                                             |
| `GET /api/me` 🔒                                                       | You, with `newScraps`, `friendRequests`, `newTestimonials` and `whoCanWrite` |
| `GET /api/repos` 🔒                                                    | Your public repositories (up to 300)                                         |
| `GET /api/profile` 🔒                                                  | Your profile, as saved                                                       |
| `POST /api/profile` 🔒                                                 | Saves name, bio, mood, "hacking on", links and featured repositories         |
| `GET /api/profile/links/suggestions` 🔒                                | Links on your public GitHub profile, to offer while editing                  |
| `POST /api/profile/language` 🔒                                        | Saves your language: `en` or `pt-BR`                                         |
| `POST /api/profile/readme` 🔒                                          | Shows the README of your `.gitkut` repository on your page, or takes it off  |
| `GET /api/profiles/:slug`                                              | A public profile, with repositories and totals                               |
| `GET /api/profiles/:slug/readme`                                       | The README of their `.gitkut` repository, already filtered                   |
| `GET /api/profiles/:slug/card.png`                                     | Image of the shared profile                                                  |
| `GET /api/profiles/:slug/invite.png`                                   | Image of the shared invite                                                   |
| `GET /api/profiles/:slug/badge.svg`                                    | Small README badge. Takes `?lang=`                                           |
| `GET /api/profiles/:slug/badge-card.svg`                               | README profile card. Takes `?lang=`                                          |
| `GET /api/profiles/:slug/badge-scraps.svg`                             | README card with chosen scraps. Takes `?lang=`                               |
| `GET /api/profiles/:slug/scraps`                                       | Scraps, newest first                                                         |
| `POST /api/profiles/:slug/scraps` 🔒                                   | Writes a scrap                                                               |
| `DELETE /api/scraps/:id` 🔒                                            | Deletes a scrap you wrote or received                                        |
| `POST /api/scraps/:id/report` 🔒                                       | Reports it: `spam`, `abuse` or `other`                                       |
| `POST`, `DELETE /api/scraps/:id/readme` 🔒                             | Puts it on your README card, or takes it off                                 |
| `POST /api/scrapbook/seen` 🔒                                          | Marks your scraps as seen                                                    |
| `POST /api/scrapbook/settings` 🔒                                      | Who can write to you: `anyone` or `friends`                                  |
| `GET /api/profiles/:slug/friends`                                      | Their friends, A to Z                                                        |
| `GET /api/profiles/:slug/friendship` 🔒                                | Where you stand with them                                                    |
| `POST /api/profiles/:slug/friendship` 🔒                               | Asks, or accepts                                                             |
| `DELETE /api/profiles/:slug/friendship` 🔒                             | Cancels, ignores or ends                                                     |
| `POST /api/profiles/:slug/compliments` 🔒                              | What you think of a friend: `trusty`, `cool` and `sexy`, from 0 to 3         |
| `GET /api/profiles/:slug/testimonials`                                 | The testimonials they accepted, the last accepted first                      |
| `GET /api/profiles/:slug/testimonial` 🔒                               | What you wrote about them, and the last scrap between you                    |
| `POST /api/profiles/:slug/testimonial` 🔒                              | Writes yours, or a new one in its place. Friends only                        |
| `GET /api/testimonials` 🔒                                             | `waiting` for you, `shown` on your page and `written` by you                 |
| `POST /api/testimonials/:id/accept` 🔒                                 | Accepts the text written at `writtenAt`; 409 if it changed since             |
| `POST /api/testimonials/:id/decline` 🔒                                | Declines it, or takes it off your page                                       |
| `DELETE /api/testimonials/:id` 🔒                                      | Deletes one you wrote                                                        |
| `POST /api/testimonials/:id/report` 🔒                                 | Reports it: `spam`, `abuse` or `other`                                       |
| `GET /api/friends` 🔒                                                  | Your friends                                                                 |
| `GET /api/friends/requests` 🔒                                         | Requests you received                                                        |
| `GET /api/friends/requests/sent` 🔒                                    | Requests you sent                                                            |
| `GET /api/friends/suggestions` 🔒                                      | People from your GitHub                                                      |
| `GET /api/news` 🔒                                                     | What your friends told about their projects, newest first, and yours         |
| `POST /api/news` 🔒                                                    | Tells your friends about one: `{ "repoId", "message" }`. One a week          |
| `DELETE /api/news` 🔒                                                  | Deletes yours                                                                |
| `POST /api/news/:id` 🔒                                                | Changes the text of yours                                                    |
| `GET /api/profiles/:slug/news`                                         | What they told, for them and their friends. Null for anyone else             |
| `POST /api/news/:id/report` 🔒                                         | Reports it: `spam`, `abuse` or `other`                                       |
| `GET`, `POST /api/invites` 🔒                                          | Your open invites; invites `{ "username": "..." }`                           |
| `DELETE /api/invites/:username` 🔒                                     | Cancels an invite                                                            |
| `GET /api/blocks` 🔒                                                   | People you blocked                                                           |
| `POST`, `DELETE /api/blocks/:username` 🔒                              | Blocks or unblocks                                                           |
| `GET /api/account/export` 🔒                                           | A file with everything stored about you                                      |
| `DELETE /api/account` 🔒                                               | Deletes your account; `confirm` must be your username                        |
| `GET /api/moderation/reports` 🔒                                       | Open reports, for `MODERATOR_GITHUB_IDS` only                                |
| `POST /api/moderation/scraps/:id`, `/testimonials/:id`, `/news/:id` 🔒 | `remove` or `keep`, for moderators                                           |

## Sessions

- The callback uses the GitHub access token once, to learn who signed in, and
  then revokes it. The token is not stored and never reaches the browser. The
  whole flow is in [docs/sign-in.md](../docs/sign-in.md).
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

An old copy is served at once and renewed after the response, so nobody waits
for GitHub. The exceptions are `?refresh=1`, a user copy more than a day old and
a first visit, when there is no copy yet.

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
GET    /api/friends/requests/sent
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
  request keeps seeing it as sent. Asking back later still accepts it. A request
  cancelled and sent again after being ignored stays ignored.
- One person can send 50 new requests a day; cancelled ones still count.
  Accepting a request is never limited. Past that the API answers 429 with
  `Retry-After`.
- `GET /api/friends/requests/sent` keeps showing an ignored request, just like one
  still waiting, so ignoring stays silent.
- `GET /api/me` includes `friendRequests`: requests waiting for an answer.
- Suggestions come only from GitHub: people on Gitkut whom the user follows
  there, who follow them, or both, each with its `reason` (`following`,
  `follower`, `mutual`). Friends, open requests, private profiles and people
  the user ignored are left out. The follow lists are read with the OAuth app
  credentials, 300 accounts each way at most, and kept for an hour in the
  Workers cache. When GitHub fails and there is no copy, the answer has
  `unavailable: true`. `followingNotOnGitkut` counts the accounts the user
  follows that have no Gitkut account yet.

## Invites

- An invite is for a GitHub account that is not on Gitkut. If it already is, the
  answer is `{ "status": "already_here", "slug": "..." }`.
- One person can have 100 open invites. Nothing is sent to the invited person.
- They become friends with whoever invited them on their first sign-in.
- Many friend requests in one day also pause new invites (429).
