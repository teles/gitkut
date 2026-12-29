import { computed } from "vue";
import { useGitkutI18n } from "../i18n";
import {
  deleteNews,
  getNews,
  getRepos,
  reportNews,
  tellNews,
} from "../services/gitkutApi";
import type { FriendNewsActions, GitkutNews } from "../types/gitkut";
import { newsErrorKey } from "../utils/news";

/** What the signed-in person's friends told, and the actions to tell them. */
export function useFriendNews(options: { key: string; enabled: () => boolean }) {
  const apiUrl = useRuntimeConfig().public.apiUrl;
  const headers = useRequestHeaders(["cookie"]);
  const { t } = useGitkutI18n();

  const request = useAsyncData<GitkutNews | null>(options.key, () =>
    options.enabled() ? getNews({ apiUrl, headers }) : Promise.resolve(null),
  );

  const actions: FriendNewsActions = {
    // Only when the form opens: the list is long, and few visits need it.
    async loadRepos() {
      try {
        return await getRepos({ apiUrl });
      } catch {
        return [];
      }
    },

    async tell(repoId, message) {
      try {
        await tellNews(repoId, message, apiUrl);
      } catch (cause) {
        return t(newsErrorKey(cause));
      }

      await request.refresh();

      return "";
    },

    async remove() {
      try {
        await deleteNews(apiUrl);
      } catch (cause) {
        const key = newsErrorKey(cause);

        return t(key === "news.error.signedOut" ? key : "news.error.delete");
      }

      await request.refresh();

      return "";
    },

    async report(news, reason) {
      try {
        await reportNews(news.id, reason, apiUrl);
      } catch (cause) {
        const key = newsErrorKey(cause);

        return t(key === "news.error.signedOut" ? key : "report.error");
      }

      await request.refresh();

      return "";
    },
  };

  return {
    // Without it the home is complete all the same.
    data: computed(() => request.data.value ?? null),
    actions,
    refresh: request.refresh,
    ready: request.then(() => undefined),
  };
}
