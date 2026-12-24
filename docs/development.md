# Development

You need Node 22 and pnpm 10. Run `pnpm install` at the root: it installs both packages.

## Without an API

```sh
pnpm storybook:web
```

Every screen is a story at `http://localhost:6006`, with made-up people. `pnpm build-storybook:web` builds it.

`NUXT_PUBLIC_USE_MSW=true pnpm dev:web` simulates the API too, but only in the browser. Pages that load on
the server, such as profiles, still need the real one.

The handlers are in `web/src/mocks/handlers.ts`. The tests use the same ones, and a request without a
handler makes the test fail.

## With the real API

### 1. GitHub OAuth App

In GitHub > Settings > Developer settings > OAuth Apps, create one with:

| Field | Value |
| --- | --- |
| Application name | `Gitkut Local` |
| Homepage URL | `http://localhost:5173` |
| Authorization callback URL | `http://localhost:8787/auth/github/callback` |

Copy the client ID and generate a client secret. An OAuth App has a single callback address, so use
another one for production. "The redirect_uri is not associated with this application" means the client ID
belongs to an app with a different callback.

### 2. Environment files

```sh
cp api/.env.example api/.env
cp web/.env.example web/.env
```

Write the client ID and secret in `api/.env`. It is the only local file for the API: don't also keep an
`api/.dev.vars`. `CORS_ALLOWED_ORIGINS` takes a comma-separated list, and localhost is only trusted on its
own while `FRONTEND_URL` is a local address.

### 3. Database and servers

```sh
pnpm db:migrations:local
pnpm dev:api   # http://localhost:8787
pnpm dev:web   # http://localhost:5173, in another terminal
```

Open `http://localhost:5173` and sign in. `curl http://localhost:8787/health` answers `{ "ok": true }` when the
API is up.

If port 8787 is taken, run the API on another one and change `NUXT_PUBLIC_API_URL` in `web/.env`, plus
`GITHUB_CALLBACK_URL` and the OAuth App.

## Before a commit

```sh
pnpm format:check
pnpm typecheck:api
pnpm typecheck:web
pnpm test
```

## Texts

Every text of the interface goes in `web/src/i18n/messages.ts`, in both languages, and is read with
`useGitkutI18n()`.

## Writing a blog post

A post is a folder in `web/content/blog`, named with its date and address, with one Markdown file for each
language: `2026-12-23-why-gitkut/pt-BR.md` and `en.md` are at `/blog/why-gitkut`. The details go at the top:

```yaml
---
title: "Por que estou fazendo uma rede social old school"
summary: "One sentence, for lists, shared links and RSS."
subject: backstage # or news, notices
cover: /images/blog/example.png # optional, from web/public
coverAlt: "What the picture shows" # required with a cover
image: /images/blog/example-card.png # optional, 1200x630, for shared links
draft: true # remove it to publish
---
```

- Leave out the comments: they are only here to explain.
- Only the dev server shows drafts. The files themselves are public, like the rest of the repository.
- Put the size of a picture after its address, `/images/blog/a.svg#480x206`, so the page does not jump.
- A quote (`>`) becomes a yellow note.
- A line in italics right after a picture becomes its caption.
- The tests check that every post is complete in both languages and that its pictures exist.
- A `docs:` commit publishes a post without releasing a new version.
