<script setup lang="ts">
import { RotateCcw } from "lucide-vue-next";
import EditProfilePage from "../../components/gitkut/EditProfilePage.vue";
import GitkutNotice from "../../components/gitkut/GitkutNotice.vue";
import RetroButton from "../../components/retro/RetroButton.vue";
import { useGitkutI18n } from "../../i18n";
import {
  getEditableProfile,
  getLinkSuggestions,
  getReadme,
  getRepos,
  saveProfile,
  setShowReadme,
} from "../../services/gitkutApi";
import type { GitkutProfileDraft } from "../../types/gitkut";
import { profileErrorKey } from "../../utils/profileEditor";

const { t } = useGitkutI18n();
const session = useGitkutSession();
const { me, error: sessionError, signingOut, signIn, signOut } = session;

await session.ready;

if (!me.value && !sessionError.value) {
  await navigateTo("/", { replace: true });
}

const requestHeaders = useRequestHeaders(["cookie"]);
const request = useAsyncData("edit-profile", async () => {
  if (!me.value) {
    return null;
  }

  const options = { apiUrl: session.apiUrl, headers: requestHeaders };
  const [profile, repos, readme, suggestedLinks] = await Promise.all([
    getEditableProfile(options),
    // The texts can still be edited while the repositories cannot be listed.
    // Both ask GitHub again: whoever is here may have just made a repository, or
    // come back from writing their README.
    getRepos({ ...options, refresh: true }).catch(() => []),
    getReadme(me.value.slug, { ...options, refresh: true }).catch(() => null),
    getLinkSuggestions(options).catch(() => []),
  ]);

  return { profile, repos, hasReadme: readme !== null, suggestedLinks };
});

await request;

const { data } = request;
// Made on the server and reused by the browser, so both ask for one image.
const version = useState("edit-profile-version", () => Date.now());
const saving = ref(false);
const saveError = ref("");
let dirty = false;

async function save(draft: GitkutProfileDraft) {
  saving.value = true;
  saveError.value = "";

  try {
    await saveProfile(draft, session.apiUrl);
    leave();
  } catch (cause) {
    saveError.value = t(profileErrorKey(cause));
    saving.value = false;
  }
}

const savingReadme = ref(false);
const readmeError = ref("");

async function changeShowReadme(show: boolean) {
  savingReadme.value = true;
  readmeError.value = "";

  try {
    const showReadme = await setShowReadme(show, session.apiUrl);
    // While it was off, nobody looked for the README.
    const readme = showReadme
      ? await getReadme(me.value?.slug ?? "", {
          apiUrl: session.apiUrl,
          refresh: true,
        }).catch(() => null)
      : null;

    if (data.value) {
      data.value = { ...data.value, hasReadme: readme !== null };
    }

    if (me.value) {
      me.value = { ...me.value, showReadme };
    }
  } catch {
    readmeError.value = t("readmeSetup.error");

    // Puts the box back as it was.
    if (me.value) {
      me.value = { ...me.value };
    }
  } finally {
    savingReadme.value = false;
  }
}

function leave() {
  dirty = false;
  window.location.href = `/${data.value?.profile.slug ?? ""}`;
}

function warnBeforeLeaving(event: BeforeUnloadEvent) {
  if (dirty) {
    event.preventDefault();
  }
}

onMounted(() => window.addEventListener("beforeunload", warnBeforeLeaving));
onBeforeUnmount(() => window.removeEventListener("beforeunload", warnBeforeLeaving));

function retry() {
  window.location.reload();
}

useHead(() => ({ title: `${t("editProfile.title")} | Gitkut` }));
</script>

<template>
  <EditProfilePage
    v-if="me && data"
    :me="me"
    :profile="data.profile"
    :repos="data.repos"
    :suggested-links="data.suggestedLinks"
    :api-url="session.apiUrl"
    :has-readme="data.hasReadme"
    :saving-readme="savingReadme"
    :readme-error="readmeError"
    :version="version"
    :saving="saving"
    :error="saveError"
    :loading="signingOut"
    @save="save"
    @cancel="leave"
    @dirty="dirty = $event"
    @set-show-readme="changeShowReadme"
    @logout="signOut"
  />

  <GitkutNotice
    v-else
    alert
    :me="me"
    :eyebrow="t('nav.profile')"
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
