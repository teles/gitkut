import { computed, ref, toValue, type MaybeRefOrGetter } from "vue";
import { useGitkutI18n } from "../i18n";
import { giveCompliments } from "../services/gitkutApi";
import type { ComplimentsControl, GitkutCompliments } from "../types/gitkut";
import { NO_COMPLIMENTS } from "../utils/compliments";
import { friendshipErrorKey, type FriendshipErrorKey } from "../utils/friends";

/** What friends say about the owner of a page, and what the viewer says. */
export function useCompliments(options: {
  slug: MaybeRefOrGetter<string>;
  /** What the page came with. */
  received: MaybeRefOrGetter<GitkutCompliments | null | undefined>;
  /** What the viewer had said. */
  given: MaybeRefOrGetter<GitkutCompliments | null | undefined>;
  /** The two are friends right now. */
  friends: MaybeRefOrGetter<boolean>;
}) {
  const apiUrl = useRuntimeConfig().public.apiUrl;
  const { t } = useGitkutI18n();

  // What the API answered to the last change, which is newer than the page.
  const saved = ref<{ given: GitkutCompliments; received: GitkutCompliments } | null>(
    null,
  );
  const busy = ref(false);
  const errorKey = ref<FriendshipErrorKey | null>(null);

  async function give(compliments: GitkutCompliments) {
    if (busy.value) {
      return;
    }

    busy.value = true;
    errorKey.value = null;

    try {
      saved.value = await giveCompliments(toValue(options.slug), compliments, apiUrl);
    } catch (cause) {
      errorKey.value = friendshipErrorKey(cause);
    } finally {
      busy.value = false;
    }
  }

  return {
    received: computed(
      () => saved.value?.received ?? toValue(options.received) ?? NO_COMPLIMENTS,
    ),
    control: computed<ComplimentsControl | null>(() =>
      toValue(options.friends)
        ? {
            given: saved.value?.given ?? toValue(options.given) ?? NO_COMPLIMENTS,
            busy: busy.value,
            error: errorKey.value ? t(errorKey.value) : "",
            give,
          }
        : null,
    ),
    /** Goes back to what the page has: a friendship that ends takes them along. */
    forget: () => {
      saved.value = null;
      errorKey.value = null;
    },
  };
}
