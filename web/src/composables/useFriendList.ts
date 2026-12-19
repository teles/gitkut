import { computed, toValue, type MaybeRefOrGetter } from "vue";
import { getFriends, getMyFriends } from "../services/gitkutApi";
import type { GitkutFriendPage } from "../types/gitkut";

/**
 * One page of someone's friends, A to Z. With `own`, the signed-in person's
 * own list, which also shows friends whose profile is private.
 */
export function useFriendList(options: {
  key: string;
  slug: MaybeRefOrGetter<string>;
  page?: MaybeRefOrGetter<number>;
  limit?: number;
  own?: boolean;
}) {
  const apiUrl = useRuntimeConfig().public.apiUrl;
  const headers = useRequestHeaders(["cookie"]);
  const page = computed(() => toValue(options.page) ?? 1);

  const request = useAsyncData<GitkutFriendPage | null>(
    options.key,
    () => {
      const slug = toValue(options.slug);

      if (!slug) {
        return Promise.resolve(null);
      }

      return options.own
        ? getMyFriends({ apiUrl, headers, page: page.value, limit: options.limit })
        : getFriends(slug, { apiUrl, page: page.value, limit: options.limit });
    },
    { watch: [page] },
  );

  return {
    data: request.data,
    failed: computed(() => Boolean(request.error.value)),
    refresh: request.refresh,
    ready: request.then(() => undefined),
  };
}
