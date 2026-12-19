<script setup lang="ts">
import { RotateCcw } from "lucide-vue-next";
import GitkutNotice from "../components/gitkut/GitkutNotice.vue";
import GitkutProfilePageSkeleton from "../components/gitkut/GitkutProfilePageSkeleton.vue";
import HomePage from "../components/gitkut/HomePage.vue";
import RetroButton from "../components/retro/RetroButton.vue";
import { useGitkutI18n } from "../i18n";
import { pickFortune } from "../i18n/fortunes";
import { getRepos } from "../services/gitkutApi";
import type { GitkutRepo } from "../types/gitkut";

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
const reposRequest = useAsyncData<GitkutRepo[]>("home-repos", () =>
  me.value
    ? getRepos({
        apiUrl: session.apiUrl,
        headers: requestHeaders,
        refresh: forceRefresh,
      }).catch(() => [])
    : Promise.resolve([]),
);

const friendList = useFriendList({
  key: "home-friends",
  slug: () => me.value?.slug ?? "",
  limit: HOME_FRIENDS,
  own: true,
});

await Promise.all([scrapbook.ready, reposRequest, friendList.ready]);

const { data: scraps, failed: scrapsFailed } = scrapbook;
const { data: friends, failed: friendsFailed } = friendList;
const repos = computed(() => reposRequest.data.value ?? []);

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
      reposRequest.refresh(),
      scrapbook.refresh(),
      friendList.refresh(),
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
    :repos="repos"
    :scraps="scraps?.scraps ?? []"
    :total-scraps="scraps?.total"
    :scraps-failed="scrapsFailed"
    :fortune="fortune"
    :actions="scrapbook.actions"
    :friends="friends ?? null"
    :friends-failed="friendsFailed"
    :loading="loading"
    @refresh="refreshHome"
    @logout="signOut"
  />
</template>
