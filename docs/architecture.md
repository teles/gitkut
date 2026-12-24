# Architecture

A pnpm workspace with two packages:

```text
gitkut/
├─ api/   Cloudflare Worker: Hono, TypeScript, D1
│  ├─ migrations/   database, in order
│  └─ src/          app.ts has the routes; each subject has its own file
└─ web/   Nuxt, rendered on the server by Cloudflare Pages
   ├─ server/       security headers of rendered pages
   └─ src/
      ├─ pages/       routes: load data and handle actions
      ├─ components/  screens and parts, without network calls
      ├─ services/    the only code that talks to the API
      ├─ i18n/        all texts, in both languages
      └─ mocks/       MSW handlers, shared by the tests and the browser
```

## Pages

| Address | Page |
| --- | --- |
| `/` | Home |
| `/dashboard` | Start page of whoever is signed in |
| `/profile/edit` · `/profile/welcome` · `/profile/account` | Editing, first steps, account and data |
| `/friends` | Requests, invites, suggestions and friends |
| `/invite/<slug>` | An invite |
| `/testimonials` | Testimonials waiting for you, on your page and written by you |
| `/privacy` | What is stored and why |
| `/<slug>` · `/<slug>/scrapbook` · `/<slug>/friends` | Public profile, scraps and friends |
| `/<slug>/testimonials` · `/<slug>/testimonials/write` | Their testimonials, and writing one |
| `/admin/reports` | Reported scraps and testimonials, for moderators |

Words the product uses, such as `friends` or `privacy`, cannot be a profile address. The list is in
`api/src/slugs.ts`.

## Database

One D1 database, `gitkut-db`, available to the Worker as `DB`.

| Table | What it holds |
| --- | --- |
| `users` | The GitHub account: number, username, name, photo and public counts |
| `profiles` | What the person wrote, their links, their language and who may write scraps |
| `featured_repos` | Chosen repositories, in order |
| `sessions` | One row per signed-in browser, with only the hash of its id |
| `scraps` | Messages, the scrap each one answers, and whether they are on the README card |
| `friendships` | One row per pair: who asked, and pending, ignored or accepted |
| `compliments` | What a friend thinks of someone, from 0 to 3 for each quality. Goes away with the friendship |
| `testimonials` | What a friend wrote about someone: waiting, declined or accepted. Goes away with the friendship |
| `testimonial_reports` | Reports of testimonials and their outcome. Outlive the testimonial; once closed, only a fingerprint of the text stays |
| `friend_request_log` | Requests of the last day, for the limit |
| `refusals` | Who ignored whose request or declined whose testimonial, so that asking again does not undo it |
| `blocks` | Who blocked whom |
| `scrap_reports` | Reports and their outcome. The copy of the text is erased when the report is closed |
| `invites` | Open invites to GitHub accounts not on Gitkut |

The first migration also created tables for communities, badges and daily views. Nothing uses them yet.

## GitHub data

Public repositories and `.gitkut` READMEs are copies, renewed when they are more than 10 minutes old. So
is the copy of a user, when that person is the one visiting. The visit that finds an old copy gets it
right away, and the copy is renewed after the response. Only the Refresh button and a copy more than a
day old wait for GitHub. Everything is read with the credentials of the OAuth App and never with
someone's token. The Refresh button lowers that to one minute. Lists of who follows whom are kept for an
hour, and the links offered in **Edit profile** for 10 minutes.

**A username can change hands, the account id cannot.** GitHub gives a username to someone else once its
owner renames the account or leaves. Repositories are read by id. A README can only be read by username,
so a page whose owner has not signed in for a day has its username checked by id first. When someone
signs in with a username that another account still carries here, that account is renewed by id, and
loses the name if GitHub no longer shows it. A page keeps its address through all of this; a new page
whose natural address is taken gets `-2`, `-3` and so on.

**GitHub is never waited for without a limit.** A request gives up after 4 seconds. After a failure, or
once the 5,000 requests of the hour are spent, GitHub is left alone for a moment and the copies are
served. One account can make the API ask GitHub 10 times a minute (`GITHUB_LIMITER`).

## Where the API runs

D1 is in the east of North America. With Smart Placement on (`api/wrangler.jsonc`), Cloudflare may run the
API near it instead of near the visitor, when it measures that the answers come sooner.

## Images

`cardLayout.ts` writes a card as SVG, and `cardImage.ts` turns it into PNG with resvg (WebAssembly).
Drawing is the most expensive thing the API does, so each image is cached for a day under a key made of
what it says. One drawn without a photo, because GitHub did not hand it over in time, is kept for 5
minutes only. README cards stay as SVG.

## Languages

The server picks the language: first the `gitkut_lang` cookie, set by the "EN | PT" selector, then the
browser's `Accept-Language`, then English. English is the reference in `messages.ts`, and TypeScript
refuses a translation that misses a text or a parameter.
