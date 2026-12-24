import { computed, ref, toValue, type MaybeRefOrGetter } from "vue";
import { useGitkutI18n } from "../i18n";
import {
  getFriendship,
  removeFriendship,
  requestFriendship,
  setBlocked,
} from "../services/gitkutApi";
import type {
  FriendRelation,
  FriendshipControl,
  FriendshipFailure,
  GitkutFriendship,
} from "../types/gitkut";
import {
  friendshipErrorKey,
  lookUpFriendship,
  type FriendshipErrorKey,
  type FriendshipLookup,
} from "../utils/friends";

/**
 * Where the signed-in person stands with the owner of a page, and the actions
 * that change it. Nothing is loaded while `enabled` is false: nobody signed in,
 * or the page is their own. When it could not be loaded, `failed` says so:
 * a page must not read that as "not friends".
 */
export function useFriendship(options: {
  key: string;
  slug: MaybeRefOrGetter<string>;
  /** Their GitHub username, which is how blocking names them. */
  username: MaybeRefOrGetter<string>;
  enabled: MaybeRefOrGetter<boolean>;
  /** Called after an action changed the relation. */
  onChange?: (before: FriendRelation, after: FriendRelation) => void;
}) {
  const apiUrl = useRuntimeConfig().public.apiUrl;
  const headers = useRequestHeaders(["cookie"]);
  const { t } = useGitkutI18n();

  // Without it the page still works, so a failure is kept as an answer
  // instead of an error: the server's "it failed" reaches the browser too.
  const request = useAsyncData<FriendshipLookup>(options.key, () =>
    lookUpFriendship(
      toValue(options.enabled) && toValue(options.slug)
        ? () => getFriendship(toValue(options.slug), { apiUrl, headers })
        : null,
    ),
  );
  const data = computed<GitkutFriendship | null>({
    get: () => request.data.value?.friendship ?? null,
    set: (friendship) => {
      request.data.value = { friendship, failed: false };
    },
  });
  const failed = computed(() => request.data.value?.failed ?? false);

  const retrying = ref(false);

  async function retry() {
    if (retrying.value) {
      return;
    }

    retrying.value = true;

    try {
      await request.refresh();
    } finally {
      retrying.value = false;
    }
  }

  const failure = computed<FriendshipFailure | null>(() =>
    failed.value ? { busy: retrying.value, retry } : null,
  );

  const busy = ref(false);
  const errorKey = ref<FriendshipErrorKey | null>(null);

  async function act(
    change: (
      slug: string,
      apiUrl: string,
    ) => Promise<{ relation: FriendRelation; since: string | null }>,
  ) {
    const current = data.value;

    if (!current || busy.value) {
      return;
    }

    busy.value = true;
    errorKey.value = null;

    try {
      const { relation, since } = await change(toValue(options.slug), apiUrl);

      // What was said goes away with the friendship.
      data.value = {
        ...current,
        relation,
        since,
        compliments: relation === current.relation ? current.compliments : null,
      };
      options.onChange?.(current.relation, relation);
    } catch (cause) {
      errorKey.value = friendshipErrorKey(cause);
    } finally {
      busy.value = false;
    }
  }

  const control = computed<FriendshipControl | null>(() => {
    if (!data.value || data.value.relation === "self") {
      return null;
    }

    return {
      relation: data.value.relation,
      since: data.value.since,
      busy: busy.value,
      error: errorKey.value ? t(errorKey.value) : "",
      add: () => act(requestFriendship),
      undo: () => act(removeFriendship),
      block: (blocking) =>
        act(async (_slug, url) => {
          await setBlocked(toValue(options.username), blocking, url);

          return { relation: blocking ? "blocked" : "none", since: null };
        }),
    };
  });

  return {
    data,
    control,
    failed,
    failure,
    relation: computed(() => data.value?.relation ?? null),
    inCommon: computed(() => data.value?.inCommon ?? null),
    ready: request.then(() => undefined),
  };
}
