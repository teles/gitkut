import { useGitkutI18n } from "../i18n";
import { getGitHubLoginUrl, getMe, logout, saveLanguage } from "../services/gitkutApi";
import type { GitkutMe } from "../types/gitkut";
import { createSignOut, SIGN_OUT_FAILED } from "../utils/session";

const SESSION_COOKIE = "gitkut_session";

/**
 * Who is signed in, for the page being rendered, with the actions that start
 * and end a session. Call it at the top of a page's setup and `await` its
 * `ready` before reading `me`.
 */
export function useGitkutSession() {
  const apiUrl = useRuntimeConfig().public.apiUrl;
  const requestHeaders = useRequestHeaders(["cookie"]);
  const {
    signingOut,
    failed: signOutFailed,
    signOut,
  } = createSignOut({
    logout: () => logout(apiUrl),
    // A full load, so nothing of the session stays in memory.
    leave: () => {
      window.location.href = "/";
    },
  });

  // The button is in the bar at the top, a few components below the page. The
  // bar reads this itself, and says by the button that it did not work.
  provide(SIGN_OUT_FAILED, signOutFailed);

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

  // The image of someone's shared page is drawn in their language, so the API
  // has to know it: the one they arrive with the first time, then whatever
  // they pick with the switch. Reading in another language on another device
  // changes nothing by itself.
  if (import.meta.client) {
    const { locale } = useGitkutI18n();

    const remember = async () => {
      const user = me.value;
      const language = locale.value;

      if (!user || user.locale === undefined || user.locale === language) {
        return;
      }

      try {
        await saveLanguage(language, apiUrl);

        if (me.value) {
          me.value = { ...me.value, locale: language };
        }
      } catch {
        // Only the image is affected, and the next visit tries again.
      }
    };

    onMounted(() => {
      if (me.value?.locale === null) {
        remember();
      }
    });
    watch(locale, remember);
  }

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

  return {
    apiUrl,
    me,
    pending,
    error,
    signingOut,
    /** The last try to sign out did not work: they are still signed in. */
    signOutFailed,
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
