# Deploy

| Part | Where | Address |
| --- | --- | --- |
| Web | Cloudflare Pages | `https://gitkut.com` |
| API | Cloudflare Worker `gitkut-api` | `https://api.gitkut.com` |
| Database | Cloudflare D1 `gitkut-db` | |

## What a push to `main` does

```mermaid
flowchart LR
  push["Push to main"] --> checks["Checks: format, tests, types, build"]
  checks --> api["Deploy the API"]
  api --> release["Version, changelog and GitHub release"]
  push --> pages["Cloudflare Pages builds and publishes the site"]
```

Pages does not wait for the checks, so for a few minutes the new site can run against the previous API.

## Migrations

No deploy applies them. Run them by hand:

```sh
pnpm db:migrations:remote
```

- A migration that **adds** something goes before the push.
- A migration that **removes** something goes after the new API is live, because the old one still
  uses it.

## Variables

The public ones are in `api/wrangler.jsonc`. The secrets are set once:

```sh
cd api
pnpm wrangler secret put GITHUB_CLIENT_ID
pnpm wrangler secret put GITHUB_CLIENT_SECRET
```

The production OAuth App uses `https://gitkut.com` as homepage and
`https://api.gitkut.com/auth/github/callback` as callback. GitHub Actions needs `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID`.

## By hand

```sh
pnpm deploy:api
pnpm build:web:prod && pnpm deploy:web
```

Two things to avoid at the root: `npx wrangler deploy`, which cannot tell which package to publish, and
`pnpm deploy` without `run`, which is a command of pnpm itself.

The site is built into `web/dist`. The security headers of static files are in `web/public/_headers`, and
those of rendered pages in `web/server/middleware/security-headers.ts`.
