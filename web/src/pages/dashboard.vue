<script setup lang="ts">
import { RotateCcw } from "lucide-vue-next";
import GitkutNotice from "../components/gitkut/GitkutNotice.vue";
import GitkutProfilePageSkeleton from "../components/gitkut/GitkutProfilePageSkeleton.vue";
import HomePage from "../components/gitkut/HomePage.vue";
import RetroButton from "../components/retro/RetroButton.vue";
import { useGitkutI18n } from "../i18n";
import { pickFortune } from "../i18n/fortunes";
import { getRepos } from "../services/gitkutApi";
import type { GitkutRepoStats } from "../types/gitkut";
import { getRepoStats } from "../utils/gitkutDisplay";

// The home of whoever is signed in: what arrived on their page, their friends
// and their numbers.
const HOME_SCRAPS = 5;
const HOME_FRIENDS = 9;

const { t, locale } = useGitkutI18n();
const session = useGitkutSession();
const { me, error: sessionError, pending, signingOut, signIn, signOut } = session;

await session.ready;

// Signed-out visitors go back to the landing page.
if (isSignedOut()) {
  await navigateTo("/", { replace: true });
}

const requestHeaders = useRequestHeaders(["cookie"]);

// The API answers from its own copy of the GitHub data, renewed every ten
// minutes. The Refresh button asks it to read GitHub again right away.
let forceRefresh = false;

const scrapbook = useScrapbook({
  key: "home-scraps",
  slug: () => me.value?.slug ?? "",
  limit: HOME_SCRAPS,
});
// Only the totals travel to the browser, not the whole list behind them.
const statsRequest = useAsyncData<GitkutRepoStats | null>(
  "home-repo-stats",
  async () => {
    if (!me.value) {
      return null;
    }

    try {
      const repos = await getRepos({
        apiUrl: session.apiUrl,
        headers: requestHeaders,
        refresh: forceRefresh,
      });

      return getRepoStats(repos, me.value.publicRepos);
    } catch {
      return null;
    }
  },
);

const friendList = useFriendList({
  key: "home-friends",
  slug: () => me.value?.slug ?? "",
  limit: HOME_FRIENDS,
  own: true,
});

const friendNews = useFriendNews({
  key: "home-news",
  enabled: () => Boolean(me.value),
});

// Without it the page is complete all the same.
const blogRequest = useFetch("/api/blog", { query: { lang: locale } });

await Promise.all([
  scrapbook.ready,
  statsRequest,
  friendList.ready,
  friendNews.ready,
  blogRequest,
]);

const { data: scraps, failed: scrapsFailed } = scrapbook;
const { data: friends, failed: friendsFailed } = friendList;
const repoStats = computed(() => statsRequest.data.value ?? null);

// The day is decided once, on the server, so the browser shows the same
// fortune even when it loads the page a moment after midnight.
const today = useState("gitkut-today", () => new Date().toISOString().slice(0, 10));
const fortune = computed(() =>
  me.value ? pickFortune(locale.value, me.value.username, today.value) : "",
);

const loading = computed(() => pending.value || signingOut.value);
const loadFailed = computed(() => Boolean(sessionError.value) && !me.value);

function isSignedOut() {
  return !me.value && !sessionError.value;
}

async function refreshHome() {
  forceRefresh = true;

  try {
    await session.refresh({ force: true });
    await Promise.all([
      statsRequest.refresh(),
      scrapbook.refresh(),
      friendList.refresh(),
      friendNews.refresh(),
    ]);
  } finally {
    forceRefresh = false;
  }

  if (isSignedOut()) {
    await navigateTo("/", { replace: true });
  }
}

useHead(() => ({ title: `${t("nav.home")} | Gitkut` }));
</script>

<template>
  <GitkutNotice
    v-if="loadFailed"
    alert
    :eyebrow="t('nav.home')"
    :title="t('home.error.title')"
    :body="t('home.error.body')"
    @login="signIn"
  >
    <RetroButton :disabled="loading" @click="refreshHome">
      <RotateCcw class="h-4 w-4" :class="{ 'animate-spin': loading }" />
      {{ t("home.error.retry") }}
    </RetroButton>
  </GitkutNotice>

  <GitkutProfilePageSkeleton v-else-if="!me" />

  <HomePage
    v-else
    :me="me"
    :repo-stats="repoStats"
    :scraps="scraps?.scraps ?? []"
    :total-scraps="scraps?.total"
    :scraps-failed="scrapsFailed"
    :fortune="fortune"
    :actions="scrapbook.actions"
    :reported="scrapbook.reported.value"
    :friends="friends ?? null"
    :friends-failed="friendsFailed"
    :news="friendNews.data.value"
    :news-actions="friendNews.actions"
    :latest-post="blogRequest.data.value?.[0] ?? null"
    :loading="loading"
    @refresh="refreshHome"
    @logout="signOut"
  />
</template>
