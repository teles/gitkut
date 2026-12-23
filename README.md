<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.png">
    <img src="docs/images/logo-light.png" alt="Gitkut" width="300">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/teles/gitkut/actions/workflows/release.yml"><img src="https://github.com/teles/gitkut/actions/workflows/release.yml/badge.svg" alt="Release"></a>
  <a href="https://github.com/teles/gitkut/actions/workflows/security.yml"><img src="https://github.com/teles/gitkut/actions/workflows/security.yml/badge.svg" alt="Security"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-a03b56" alt="MIT license"></a>
  <a href="https://gitkut.com"><img src="https://img.shields.io/badge/live-gitkut.com-a03b56" alt="Live at gitkut.com"></a>
  <a href="https://gitkut.com/teles"><img src="https://api.gitkut.com/api/profiles/teles/badge.svg?lang=en" alt="Leave me a scrap on Gitkut"></a>
</p>

<p align="center"><strong>Your GitHub, but 2004. Made for fun, not for addiction.</strong></p>

<p align="center">
  <a href="https://gitkut.com">Create your page</a> ·
  <a href="https://gitkut.com/teles">See a real one</a> ·
  <a href="https://youtu.be/hozsd9MBxZI">Watch the video</a> ·
  <a href="https://gitkut.com/privacy">How we treat your data</a>
</p>

![A Gitkut profile: photo, mood, featured repositories, friends and GitHub stats](docs/images/profile.png)

Gitkut turns your GitHub into a retro profile, in the spirit of Orkut. Sign in, tell everyone your
mood, pick your favorite repositories and share one link. Friends sign in and leave you scraps.

- **A page of your own** at `gitkut.com/you`, with your mood, bio, up to 6 repositories and real GitHub stats.
- **Scraps:** public messages friends leave on your page. Newest first, always.
- **Friends need a yes from both sides.** Ignoring a request is silent.
- **Invites:** send your link to someone on GitHub, and you are friends as soon as they join.
- **Cards for your GitHub README,** including one with the scraps you picked.
- **A README on your page:** create a public `.gitkut` repository and its README shows up on your profile.
- **Links that look good** in chats: every profile and invite has its own image.
- **You are in control:** block, report, download your data or delete your account at any time.
- **English and Brazilian Portuguese.**
- **No algorithm, no ranking, no view counter, no ads, no third-party scripts.**

| Scraps from your friends                                             | Friends and invites                                                         |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| ![A scrapbook with messages from friends](docs/images/scrapbook.png) | ![A friend request and the form to invite someone](docs/images/friends.png) |

| Home                                                      | Phone                                                                             |
| --------------------------------------------------------- | --------------------------------------------------------------------------------- |
| ![Home page: Your GitHub, but 2004](docs/images/home.png) | <img src="docs/images/mobile-profile.png" alt="A profile on a phone" width="220"> |

| The card of a shared link                                                  | The card of an invite                                                    |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| ![Card with photo, name, mood and repositories](docs/images/link-card.png) | ![Card that says who invited you to Gitkut](docs/images/invite-card.png) |

[![Watch the 37-second demo on YouTube](docs/images/video-thumb.png)](https://youtu.be/hozsd9MBxZI)

### Put it on your GitHub README

Pick up to three scraps, and they become a card. It updates by itself when you change your mind.

<p align="center">
  <img src="docs/images/readme-scraps.svg" alt="README card with three scraps from friends">
</p>

```md
[![My scraps on Gitkut](https://api.gitkut.com/api/profiles/YOUR_USERNAME/badge-scraps.svg?lang=en)](https://gitkut.com/YOUR_USERNAME/scrapbook)
```

The profile card is `badge-card.svg` and the small badge is `badge.svg`. The code for all three, ready
to copy, is in [Edit profile](https://gitkut.com/profile/edit#readme).

## Table of Contents

- [Privacy and security](#privacy-and-security)
- [Background](#background)
- [Install](#install)
- [Usage](#usage)
- [Documentation](#documentation)
- [Maintainers](#maintainers)
- [Thanks](#thanks)
- [Contributing](#contributing)
- [License](#license)

## Privacy and security

Gitkut asks GitHub for **no extra permission**, so it only sees what is already public: no private
code, no e-mail, and it cannot change anything there. The GitHub token is used once, to learn who
signed in, and then revoked. What is stored, why, and who can see it is on the
[privacy page](https://gitkut.com/privacy).

The security checklist, organized by the OWASP Top 10, is in [SECURITY.md](SECURITY.md), with the way
to report a vulnerability. Please don't open a public issue for one.

## Background

Social networks used to be places you visited and then left. Gitkut brings that to the people you
code with. A feature that needs streaks, endless scrolling or insistent notifications to work does not
belong here.

### How it works

```mermaid
flowchart LR
  visitor["Browser"]
  readme["GitHub READMEs and chat apps"]
  subgraph Cloudflare
    web["Web: Nuxt, rendered on Pages"]
    api["API: Hono on a Worker"]
    db[("D1: profiles, scraps, friends, sessions")]
    cache[("Cache: GitHub data and drawn cards")]
  end
  github["GitHub: sign-in and public data"]

  visitor --> web
  visitor -->|"session cookie"| api
  web --> api
  readme -->|"SVG and PNG cards"| api
  api --> db
  api --> cache
  api -->|"public data only"| github
```

- **GitHub data is a copy,** renewed every 10 minutes. When GitHub does not answer, pages still open.
- **The API draws the cards.** An image is drawn again only when what it says changes.
- **A README is data, not HTML.** The API reads it into a list of allowed elements, and the site never
  handles markup someone else wrote.

A friendship goes through these states:

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Pending: request sent
  Pending --> Friends: accepted, or asked back
  Pending --> Ignored: ignored, in silence
  Pending --> [*]: cancelled
  Ignored --> Friends: asked back later
  Friends --> [*]: removed, in silence
  [*] --> Friends: joined through an invite
```

More in [docs/architecture.md](docs/architecture.md).

## Install

You need Node 22 and pnpm 10.

```sh
git clone https://github.com/teles/gitkut.git
cd gitkut
pnpm install
```

## Usage

To look around without an account or an API, open every screen in Storybook, with made-up people:

```sh
pnpm storybook:web   # http://localhost:6006
```

To sign in for real you need a GitHub OAuth App and a local database. It takes a few minutes:
[docs/development.md](docs/development.md).

| Command                                     | What it does                              |
| ------------------------------------------- | ----------------------------------------- |
| `pnpm dev:web`                              | Web app at `localhost:5173`               |
| `pnpm dev:api`                              | API at `localhost:8787`                   |
| `pnpm test`                                 | Tests of the API and the web app (Vitest) |
| `pnpm typecheck:api` · `pnpm typecheck:web` | Types                                     |
| `pnpm format` · `pnpm format:check`         | Prettier                                  |
| `pnpm storybook:web`                        | Components and screens, state by state    |
| `pnpm db:migrations:local`                  | Creates or updates the local database     |
| `pnpm build:web:prod`                       | Production build of the web app           |

## Documentation

| Document                             | What's in it                                                              |
| ------------------------------------ | ------------------------------------------------------------------------- |
| [Features](docs/features.md)         | How profiles, scraps, friends, invites and cards behave, with every limit |
| [Architecture](docs/architecture.md) | Code layout, database and where data comes from                           |
| [Sign-in](docs/sign-in.md)           | The sign-in with GitHub, step by step                                     |
| [Development](docs/development.md)   | OAuth App, environment files, local database, languages and mocks         |
| [Deploy](docs/deploy.md)             | How a push reaches production, migrations and secrets                     |
| [API](api/README.md)                 | Every route and its rules                                                 |
| [Security](SECURITY.md)              | OWASP checklist, known limits and how to report a problem                 |

## Maintainers

[José Teles](https://github.com/teles)

## Thanks

- Icons: [Silk](https://github.com/nismo-camassia/famfamfam-silk-svg), by Mark James, as SVG by nismo-camassia (CC BY 4.0), and [Lucide](https://lucide.dev).
- Fonts: [Arimo](https://fonts.google.com/specimen/Arimo) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/), under the SIL Open Font License.
- The Octocat, Hubot and the bots in the screenshots belong to GitHub and their owners. The messages are made up.

## Contributing

Issues and pull requests are welcome. Before opening a pull request, run `pnpm format:check`,
`pnpm typecheck:api`, `pnpm typecheck:web` and `pnpm test`. A few things to know:

- Every text of the interface exists in English and Brazilian Portuguese, in `web/src/i18n/messages.ts`.
- Commit messages follow Conventional Commits: versions and the [changelog](CHANGELOG.md) come from them.
- New dependency versions wait 7 days before they can be installed (`pnpm-workspace.yaml`).
- A feature that stores or shares something new also updates the privacy page and the data export.

## License

[MIT](LICENSE) © José Teles. The icons and fonts keep their own licenses, listed in [Thanks](#thanks).

Gitkut is not affiliated with GitHub, Google or Orkut.
