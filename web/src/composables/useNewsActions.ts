import { useGitkutI18n } from "../i18n";
import { deleteNews, editNews, reportNews } from "../services/gitkutApi";
import type { NewsItemActions } from "../types/gitkut";
import { newsErrorKey } from "../utils/news";

/** What can be done with one piece of news, wherever it shows. */
export function useNewsActions(
  refresh: () => Promise<unknown>,
): Required<NewsItemActions> {
  const apiUrl = useRuntimeConfig().public.apiUrl;
  const { t } = useGitkutI18n();

  async function act(
    change: () => Promise<void>,
    failure: "news.error.edit" | "news.error.delete" | "report.error",
  ): Promise<string> {
    try {
      await change();
    } catch (cause) {
      const key = newsErrorKey(cause);

      return t(key === "news.error.signedOut" ? key : failure);
    }

    await refresh();

    return "";
  }

  return {
    edit: (news, message) =>
      act(() => editNews(news.id, message, apiUrl), "news.error.edit"),
    remove: () => act(() => deleteNews(apiUrl), "news.error.delete"),
    report: (news, reason) =>
      act(() => reportNews(news.id, reason, apiUrl), "report.error"),
  };
}
