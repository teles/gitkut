# Security

To report a vulnerability, use **Report a vulnerability** in the Security tab of this
repository. Please do not open a public issue.

## OWASP Top 10 (2025)

| Item                 | In Gitkut                                                                                                                                                                                                                                                                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A01 Access control   | Every action is checked on the API against the session. Requests that change data must come from the Gitkut site. Moderation routes answer 404 to everyone else.                                                                                                                                                                                             |
| A02 Misconfiguration | Security headers on the site and the API, no framing, HTTPS only. Production does not trust localhost. Errors are generic.                                                                                                                                                                                                                                   |
| A03 Supply chain     | Locked installs, a week of waiting for new versions, no install scripts, actions pinned by commit, `pnpm audit` and CodeQL on every push and every week.                                                                                                                                                                                                     |
| A04 Cryptography     | Session ids are 256 random bits and only their SHA-256 hash is stored. The GitHub token carries no extra permission, is used once, at sign-in, and is then revoked, never stored. There are no passwords.                                                                                                                                                    |
| A05 Injection        | SQL values are always bound. Vue escapes all text, and nothing people write is used as HTML: a README is drawn from a list of allowed elements. Only the blog posts, which are files of this repository, are shown as HTML. Text drawn in images is escaped. Invisible and control characters are removed from scraps.                                       |
| A06 Insecure design  | Daily limits per account on scraps, friend requests and reports, a limit per address on sign-ins and writes, and a limit per account on what it can make the API ask GitHub. A sign-in only starts on a page of Gitkut. Ignoring and declining hold when the other person asks again. Blocking, reporting and deleting an account are available to everyone. |
| A07 Authentication   | Sign-in is GitHub's, protected by a random state. The session cookie is `HttpOnly`, `Secure` and `SameSite=Lax`, lasts 30 days and is revoked on sign-out.                                                                                                                                                                                                   |
| A08 Integrity        | Nothing is deployed to the API before the checks of the API and the site pass. Only the release job can write to the repository.                                                                                                                                                                                                                             |
| A09 Logging          | The API logs refused origins, limits reached, reports, moderation, deleted accounts and failures to reach GitHub, without saying who or what was written: a route is logged as it is declared, never with the name in its address.                                                                                                                           |
| A10 Error handling   | When in doubt, refuse: a bad body, session or setting never becomes access.                                                                                                                                                                                                                                                                                  |

## Known limits

- The content policy of the site still allows inline scripts, which Nuxt needs to start the page.
- Cloudflare Pages deploys the site on its own when `main` changes, without waiting for the checks.
- A moderator can remove a scrap, but there is no way yet to suspend an account.
