import { computed, ref, toValue, type MaybeRefOrGetter } from "vue";
import { useGitkutI18n } from "../i18n";
import { deleteScrap, getScraps, postScrap } from "../services/gitkutApi";
import type { GitkutScrap, GitkutScrapPage, ScrapActions } from "../types/gitkut";
import { scrapErrorKey, type ScrapErrorKey } from "../utils/scraps";

/**
 * The scraps on one page, with the actions that change them. Every change
 * reads the list again, so what is on screen is what the API has.
 */
export function useScrapbook(options: {
  /** Names this list among the page's requests. */
  key: string;
  /** Whose scrapbook. Nothing is loaded while it is empty. */
  slug: MaybeRefOrGetter<string>;
  page?: MaybeRefOrGetter<number>;
  limit?: number;
}) {
  const apiUrl = useRuntimeConfig().public.apiUrl;
  const { t } = useGitkutI18n();
  const slug = computed(() => toValue(options.slug));
  const page = computed(() => toValue(options.page) ?? 1);

  const request = useAsyncData<GitkutScrapPage | null>(
    options.key,
    () =>
      slug.value
        ? getScraps(slug.value, { apiUrl, page: page.value, limit: options.limit })
        : Promise.resolve(null),
    { watch: [page] },
  );
  const { data, error, pending, refresh } = request;

  const posting = ref(false);
  const postErrorKey = ref<ScrapErrorKey | null>(null);
  const postError = computed(() => (postErrorKey.value ? t(postErrorKey.value) : ""));

  /** Writes on this scrapbook. Resolves to whether the scrap was stored. */
  async function post(message: string): Promise<boolean> {
    posting.value = true;
    postErrorKey.value = null;

    try {
      await postScrap(slug.value, message, apiUrl);
    } catch (cause) {
      postErrorKey.value = scrapErrorKey(cause);
      posting.value = false;

      return false;
    }

    await refresh();
    posting.value = false;

    return true;
  }

  const actions: ScrapActions = {
    async reply(scrap: GitkutScrap, message: string) {
      if (!scrap.authorSlug) {
        return t("scraps.error.generic");
      }

      try {
        await postScrap(scrap.authorSlug, message, apiUrl);
      } catch (cause) {
        return t(scrapErrorKey(cause));
      }

      // Replying to the owner of this page lands on this very list.
      if (scrap.authorSlug === slug.value) {
        await refresh();
      }

      return "";
    },

    async remove(scrap: GitkutScrap) {
      try {
        await deleteScrap(scrap.id, apiUrl);
      } catch (cause) {
        return scrapErrorKey(cause) === "scraps.error.signedOut"
          ? t("scraps.error.signedOut")
          : t("scraps.error.delete");
      }

      await refresh();

      return "";
    },
  };

  return {
    data,
    /** The list could not be read. */
    failed: computed(() => Boolean(error.value)),
    pending,
    posting,
    postError,
    post,
    actions,
    refresh,
    ready: request.then(() => undefined),
  };
}
