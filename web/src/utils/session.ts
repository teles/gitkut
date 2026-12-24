import { ref, type InjectionKey, type Ref } from "vue";

/**
 * Lets the bar at the top of every page say that signing out failed, right by
 * the button. Nothing provides it in Storybook, where nobody signs out.
 */
export const SIGN_OUT_FAILED: InjectionKey<Ref<boolean>> = Symbol(
  "gitkut-sign-out-failed",
);

/**
 * Signing out, and what the button has to show meanwhile. `leave` goes to a
 * page for nobody in particular, and is only called once the session is over:
 * when ending it fails, the person is still signed in and has to be told.
 */
export function createSignOut(options: {
  logout: () => Promise<unknown>;
  leave: () => void;
}) {
  const signingOut = ref(false);
  const failed = ref(false);

  async function signOut() {
    signingOut.value = true;
    failed.value = false;

    try {
      await options.logout();
      // Still "signing out" from here on: the page is on its way out.
      options.leave();
    } catch {
      failed.value = true;
      signingOut.value = false;
    }
  }

  return { signingOut, failed, signOut };
}

/**
 * Whether asking who is signed in got no answer. That is not the same as
 * nobody being signed in: the page says it could not load and offers to try
 * again, instead of sending the person away or showing nothing. An error that
 * comes later, from reading the session again, keeps who was there.
 */
export function sessionFailed(me: unknown, error: unknown): boolean {
  return Boolean(error) && !me;
}
