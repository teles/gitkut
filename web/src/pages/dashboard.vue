<script setup lang="ts">
import { RotateCcw } from "lucide-vue-next";
import GitkutProfilePageSkeleton from "../components/gitkut/GitkutProfilePageSkeleton.vue";
import GitkutTopbar from "../components/gitkut/GitkutTopbar.vue";
import PublicProfilePage from "../components/gitkut/PublicProfilePage.vue";
import RetroButton from "../components/retro/RetroButton.vue";
import { gitkutBadgesFixture } from "../mocks/fixtures/badges";
import { gitkutCommunitiesFixture } from "../mocks/fixtures/communities";
import { gitkutScrapsFixture } from "../mocks/fixtures/scraps";
import { getGitHubLoginUrl, logout } from "../services/gitkutApi";
import type { GitkutRepo, GitkutUser } from "../types/gitkut";

type DashboardData = {
  user: GitkutUser | null;
  repos: GitkutRepo[];
};

const config = useRuntimeConfig();
const apiUrl = config.public.apiUrl;
const requestHeaders = useRequestHeaders(["cookie"]);

const logoutLoading = ref(false);

// The API answers from its own copy of the GitHub data, renewed every ten
// minutes. The Refresh button asks it to read GitHub again right away.
let forceRefresh = false;

const { data, pending, error, refresh } = await useAsyncData(
  "dashboard",
  async (): Promise<DashboardData> => {
    const query = forceRefresh ? { refresh: "1" } : undefined;

    const user = await $fetch<GitkutUser>(`${apiUrl}/api/me`, {
      headers: requestHeaders,
      credentials: "include",
      query,
    }).catch((err) => {
      if (err?.status === 401 || err?.statusCode === 401) return null;
      throw err;
    });

    if (!user) {
      return { user: null, repos: [] };
    }

    const repos = await $fetch<GitkutRepo[]>(`${apiUrl}/api/repos`, {
      headers: requestHeaders,
      credentials: "include",
      query,
    }).catch(() => [] as GitkutRepo[]);

    return { user, repos };
  },
);

const me = computed(() => data.value?.user ?? null);
const repos = computed(() => data.value?.repos ?? []);
const loading = computed(() => pending.value || logoutLoading.value);
const loadFailed = computed(() => Boolean(error.value) && !loading.value);

// Signed-out visitors go back to the landing page. Redirect from here and not
// from inside the fetcher above: after its first `await` the fetcher no longer
// has the Nuxt context on the server, and navigateTo() throws there.
if (isSignedOut()) {
  await navigateTo("/", { replace: true });
}

function isSignedOut() {
  return Boolean(data.value) && !data.value?.user;
}

async function refreshDashboard() {
  forceRefresh = true;

  try {
    await refresh();
  } finally {
    forceRefresh = false;
  }

  if (isSignedOut()) {
    await navigateTo("/", { replace: true });
  }
}

function loginWithGitHub() {
  window.location.href = getGitHubLoginUrl(apiUrl);
}

async function logoutFromGitkut() {
  logoutLoading.value = true;
  try {
    await logout(apiUrl);
    await navigateTo("/");
  } catch {
    logoutLoading.value = false;
  }
}
</script>

<template>
  <div
    v-if="loadFailed"
    class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink"
  >
    <GitkutTopbar @login="loginWithGitHub" />

    <main class="mx-auto flex w-full max-w-3xl flex-grow items-center px-6 py-12">
      <section
        class="w-full rounded-lg border border-gitkut-lineSoft bg-white p-8 text-center shadow-retro"
        role="alert"
      >
        <p
          class="font-mono text-xs font-bold uppercase tracking-[0.08em] text-gitkut-primary"
        >
          dashboard
        </p>
        <h1 class="mt-2 text-3xl font-bold text-gitkut-ink">
          We couldn't load your dashboard
        </h1>
        <p class="mt-3 text-sm leading-6 text-gitkut-muted">
          Gitkut had trouble reaching its API. Try again in a moment.
        </p>
        <RetroButton class="mt-6" @click="refreshDashboard">
          <RotateCcw class="h-4 w-4" />
          Try again
        </RetroButton>
      </section>
    </main>
  </div>

  <GitkutProfilePageSkeleton
    v-else-if="loading || !me"
    authenticated
    :username="me?.username ?? ''"
  />

  <PublicProfilePage
    v-else
    :user="me"
    :repos="repos"
    :scraps="gitkutScrapsFixture"
    :communities="gitkutCommunitiesFixture"
    :badges="gitkutBadgesFixture"
    authenticated
    :loading="loading"
    @refresh="refreshDashboard"
    @logout="logoutFromGitkut"
  />
</template>
