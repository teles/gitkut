import { getGitHubLoginUrl, getMe, logout } from "../services/gitkutApi";
import type { GitkutMe } from "../types/gitkut";

const SESSION_COOKIE = "gitkut_session";

/**
 * Who is signed in, for the page being rendered, with the actions that start
 * and end a session. Call it at the top of a page's setup and `await` its
 * `ready` before reading `me`.
 */
export function useGitkutSession() {
  const apiUrl = useRuntimeConfig().public.apiUrl;
  const requestHeaders = useRequestHeaders(["cookie"]);
  const signingOut = ref(false);

  // The Refresh button asks the API to read GitHub again; an ordinary load is
  // answered from the copy the API keeps.
  let forceRefresh = false;

  const request = useAsyncData<GitkutMe | null>("gitkut-session", () => {
    // The session cookie is not readable by scripts, so only the server can
    // tell that there is none and skip the request.
    if (import.meta.server && !hasSessionCookie(requestHeaders.cookie)) {
      return Promise.resolve(null);
    }

    return getMe({ apiUrl, headers: requestHeaders, refresh: forceRefresh });
  });
  const { data: me, pending, error, refresh: reload } = request;

  async function refresh(options: { force?: boolean } = {}) {
    forceRefresh = Boolean(options.force);

    try {
      await reload();
    } finally {
      forceRefresh = false;
    }
  }

  function signIn() {
    window.location.href = getGitHubLoginUrl(apiUrl);
  }

  async function signOut() {
    signingOut.value = true;

    try {
      await logout(apiUrl);
      // A full load, so nothing of the session stays in memory.
      window.location.href = "/";
    } catch {
      signingOut.value = false;
    }
  }

  return {
    apiUrl,
    me,
    pending,
    error,
    signingOut,
    /** Resolves when the first answer about the session is in. */
    ready: request.then(() => undefined),
    refresh,
    signIn,
    signOut,
  };
}

function hasSessionCookie(cookieHeader: string | undefined): boolean {
  return (cookieHeader ?? "")
    .split(";")
    .some((cookie) => cookie.trim().startsWith(`${SESSION_COOKIE}=`));
}
