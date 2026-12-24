# Authentication

People sign in with GitHub. Gitkut has no passwords, asks for no extra permission, and does not keep the
GitHub token.

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant A as Gitkut API
  participant G as GitHub

  B->>A: GET /auth/github
  A-->>B: state cookie, redirect to GitHub (no scope)
  B->>G: Authorize Gitkut
  G-->>B: Redirect to /auth/github/callback with code and state
  B->>A: code, state and the state cookie
  A->>A: Refuse if the two states differ
  A->>G: Exchange the code, with the client secret
  G-->>A: Access token
  A->>G: Read the public profile
  A->>A: Save the profile, create a session in D1
  A->>G: Revoke the token
  A-->>B: Session cookie, redirect to the site
```

## What protects each step

- **No scope.** Without one, GitHub only gives public information: no private repositories, no private
  e-mail, no changes.
- **`state`.** A random value kept in an `HttpOnly` cookie for 10 minutes. It has to come back unchanged,
  so nobody can finish in your browser a sign-in started somewhere else.
- **The client secret stays in the Worker.** The site never receives it.
- **The token is used once and revoked,** even when the sign-in fails halfway. It is never stored, logged or
  sent to the browser. If it still carries a permission from an older version of Gitkut, the whole
  authorization is revoked, and GitHub asks again next time.

## The session

- The `gitkut_session` cookie holds a random id. It is `HttpOnly`, `Secure` in production and
  `SameSite=Lax`, and lasts 30 days.
- D1 keeps only the SHA-256 hash of the id, so a copy of the database cannot be used to sign in.
- Signing out deletes the session on the server too.
- Requests that change data must have an `Origin` from the allowlist, or they get 403.

## Where a sign-in can start

Only on a page of Gitkut. A visit to `/auth/github` that the browser says came from another site, from a
link in an app or from the address bar is sent to the home page, or to the invite page when it carries an
invite, where the person can read what is about to happen and click. A browser that says nothing about
where it came from can sign in, but its invite then waits as a friend request instead of becoming a
friendship.

Anything that goes wrong on the way back from GitHub, such as taking more than 10 minutes, returns the
person to the home page, which says the sign-in did not work.

## After signing in

A new person goes to `/profile/welcome`. Everyone else goes to `/dashboard`, or back to the invite they came
from. The invite travels in its own cookie, which also lasts 10 minutes.

GitHub's documentation: [authorizing OAuth
apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) and
[scopes](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps).
