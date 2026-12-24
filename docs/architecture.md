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
| `testimonial_reports` | Reports of testimonials and their outcome. Outlive the testimonial |
| `friend_request_log` | Requests of the last day, for the limit |
| `blocks` | Who blocked whom |
| `scrap_reports` | Reports and their outcome |
| `invites` | Open invites to GitHub accounts not on Gitkut |

The first migration also created tables for communities, badges and daily views. Nothing uses them yet.

## GitHub data

Users, public repositories and `.gitkut` READMEs are copies, renewed when they are more than 10 minutes
old. The visit that finds an old copy gets it right away, and the copy is renewed after the response. Only
the Refresh button and a copy more than a day old wait for GitHub. Everything is read with the
credentials of the OAuth App and never with someone's token. The Refresh button lowers that to one
minute. Lists of who follows whom are kept for an hour.

## Where the API runs

D1 is in the east of North America. With Smart Placement on (`api/wrangler.jsonc`), Cloudflare may run the
API near it instead of near the visitor, when it measures that the answers come sooner.

## Images

`cardLayout.ts` writes a card as SVG, and `cardImage.ts` turns it into PNG with resvg (WebAssembly).
Drawing is the most expensive thing the API does, so each image is cached under a key made of what it
says. README cards stay as SVG.

## Languages

The server picks the language: first the `gitkut_lang` cookie, set by the "EN | PT" selector, then the
browser's `Accept-Language`, then English. English is the reference in `messages.ts`, and TypeScript
refuses a translation that misses a text or a parameter.
