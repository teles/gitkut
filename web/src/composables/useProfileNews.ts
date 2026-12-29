import { computed } from "vue";
import { getProfileNews } from "../services/gitkutApi";
import type { GitkutNewsItem } from "../types/gitkut";
import { useNewsActions } from "./useNewsActions";

/** What the owner of a page told their friends, when the reader may see it. */
export function useProfileNews(options: {
  key: string;
  slug: string;
  /** Whether somebody is signed in: nobody else is shown any. */
  enabled: () => boolean;
}) {
  const apiUrl = useRuntimeConfig().public.apiUrl;
  const headers = useRequestHeaders(["cookie"]);

  const request = useAsyncData<GitkutNewsItem | null>(options.key, () =>
    options.enabled() && options.slug
      ? getProfileNews(options.slug, { apiUrl, headers })
      : Promise.resolve(null),
  );

  return {
    // Without it the page is complete all the same.
    data: computed(() => request.data.value ?? null),
    actions: useNewsActions(request.refresh),
    refresh: request.refresh,
    ready: request.then(() => undefined),
  };
}
