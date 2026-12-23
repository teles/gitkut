import { computed } from "vue";
import { getPublicProfile, GitkutApiError } from "../services/gitkutApi";
import type { GitkutPublicProfile } from "../types/gitkut";
import { getPublicProfileSlugFromPath } from "../utils/profileRoutes";

export type PublicProfileStatus = "ok" | "notFound" | "reserved" | "error";

type PublicProfileState = {
  status: PublicProfileStatus;
  profile: GitkutPublicProfile | null;
};

/**
 * The public profile named by the address being shown: /<slug> and the pages
 * under it. Also tells the server which HTTP status to answer with.
 */
export function usePublicProfile() {
  const route = useRoute();
  const apiUrl = useRuntimeConfig().public.apiUrl;
  const event = useRequestEvent();
  const rawSlug = Array.isArray(route.params.slug)
    ? route.params.slug[0]
    : route.params.slug;
  const slug = getPublicProfileSlugFromPath(`/${rawSlug ?? ""}`);

  const request = useAsyncData<PublicProfileState>(
    `public-profile-${slug ?? "reserved"}`,
    async () => {
      if (!slug) {
        return { status: "reserved", profile: null };
      }

      try {
        return { status: "ok", profile: await getPublicProfile(slug, apiUrl) };
      } catch (cause) {
        // Only a 404 means there is no such profile. Anything else is a
        // problem on our side, and the page says so instead of blaming the address.
        const missing = cause instanceof GitkutApiError && cause.status === 404;

        return { status: missing ? "notFound" : "error", profile: null };
      }
    },
  );

  const status = computed<PublicProfileStatus>(
    () => request.data.value?.status ?? "error",
  );

  return {
    /** The profile's address, or null when the address is not a profile's. */
    slug,
    rawSlug: rawSlug ?? "",
    status,
    profile: computed(() => request.data.value?.profile ?? null),
    refresh: () => request.refresh(),
    /** The first answer has not arrived yet. */
    loading: computed(() => request.pending.value && !request.data.value),
    ready: request.then(() => {
      if (event && status.value !== "ok") {
        setResponseStatus(event, status.value === "error" ? 503 : 404);
      }
    }),
  };
}
