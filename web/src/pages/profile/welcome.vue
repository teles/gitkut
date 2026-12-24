<script setup lang="ts">
import { RotateCcw } from "lucide-vue-next";
import GitkutNotice from "../../components/gitkut/GitkutNotice.vue";
import WelcomePage from "../../components/gitkut/WelcomePage.vue";
import RetroButton from "../../components/retro/RetroButton.vue";
import { useGitkutI18n } from "../../i18n";
import {
  getEditableProfile,
  getFriendship,
  getRepos,
  saveProfile,
} from "../../services/gitkutApi";
import type { GitkutProfileDraft } from "../../types/gitkut";
import { profileErrorKey } from "../../utils/profileEditor";
import { profileSlugFromQuery } from "../../utils/profileRoutes";
import { profileCardUrl } from "../../utils/share";

// Where the API sends someone after their first sign-in. It stays open to
// everyone signed in: nothing here is only for new people.
const { t } = useGitkutI18n();
const session = useGitkutSession();
const { me, error: sessionError, signingOut, signIn, signOut } = session;

await session.ready;

if (!me.value && !sessionError.value) {
  await navigateTo("/", { replace: true });
}

const requestHeaders = useRequestHeaders(["cookie"]);
// The address is whatever someone typed: only a clean slug is looked up and shown.
const invitedBy = profileSlugFromQuery(useRoute().query.friend);
const request = useAsyncData("welcome-profile", async () => {
  if (!me.value) {
    return null;
  }

  const options = { apiUrl: session.apiUrl, headers: requestHeaders };
  const [profile, repos, friendship] = await Promise.all([
    getEditableProfile(options),
    getRepos(options).catch(() => []),
    // The address says who invited them; the API says if it is true.
    invitedBy ? getFriendship(invitedBy, options).catch(() => null) : null,
  ]);

  const newFriend = friendship?.relation === "friends" ? invitedBy : "";

  return { profile, repos, newFriend };
});

await request;

const { data } = request;
const step = ref<"edit" | "share">("edit");
const saving = ref(false);
const saveError = ref("");
const version = ref(0);
const cardUrl = computed(() =>
  profileCardUrl(session.apiUrl, data.value?.profile.slug ?? "", version.value),
);

function showCard() {
  version.value = Date.now();
  step.value = "share";
  window.scrollTo({ top: 0 });
}

async function save(draft: GitkutProfileDraft) {
  saving.value = true;
  saveError.value = "";

  try {
    await saveProfile(draft, session.apiUrl);
    showCard();
  } catch (cause) {
    saveError.value = t(profileErrorKey(cause));
  } finally {
    saving.value = false;
  }
}

function retry() {
  window.location.reload();
}

useHead(() => ({
  title: `${step.value === "edit" ? t("welcome.eyebrow") : t("welcome.ready")} | Gitkut`,
}));
</script>

<template>
  <WelcomePage
    v-if="me && data"
    :me="me"
    :profile="data.profile"
    :repos="data.repos"
    :step="step"
    :card-url="cardUrl"
    :new-friend="data.newFriend"
    :api-url="session.apiUrl"
    :version="version"
    :saving="saving"
    :error="saveError"
    :loading="signingOut"
    @save="save"
    @skip="showCard"
    @logout="signOut"
  />

  <GitkutNotice
    v-else
    alert
    :me="me"
    :eyebrow="t('welcome.eyebrow')"
    :title="t('editProfile.loadError.title')"
    :body="t('home.error.body')"
    @login="signIn"
    @logout="signOut"
  >
    <RetroButton @click="retry">
      <RotateCcw class="h-4 w-4" />
      {{ t("home.error.retry") }}
    </RetroButton>
  </GitkutNotice>
</template>
