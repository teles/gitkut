<script setup lang="ts">
import { RotateCcw } from "lucide-vue-next";
import AccountPage from "../../components/gitkut/AccountPage.vue";
import GitkutNotice from "../../components/gitkut/GitkutNotice.vue";
import RetroButton from "../../components/retro/RetroButton.vue";
import { useGitkutI18n } from "../../i18n";
import {
  deleteAccount,
  getAccountExportUrl,
  getBlocked,
  setBlocked,
} from "../../services/gitkutApi";

const { t } = useGitkutI18n();
const session = useGitkutSession();
const { me, error: sessionError, signingOut, signIn, signOut } = session;

await session.ready;

if (!me.value && !sessionError.value) {
  await navigateTo("/", { replace: true });
}

const headers = useRequestHeaders(["cookie"]);
const request = useAsyncData("blocked-people", () =>
  me.value
    ? getBlocked({ apiUrl: session.apiUrl, headers }).catch(() => null)
    : Promise.resolve(null),
);

await request;

const { data: blocked, refresh } = request;
const unblocking = ref("");
const unblockFailed = ref(false);
const deleting = ref(false);
const deleteFailed = ref(false);

async function unblock(username: string) {
  unblocking.value = username;
  unblockFailed.value = false;

  try {
    await setBlocked(username, false, session.apiUrl);
    await refresh();
  } catch {
    unblockFailed.value = true;
  } finally {
    unblocking.value = "";
  }
}

async function removeAccount() {
  if (!me.value) {
    return;
  }

  deleting.value = true;
  deleteFailed.value = false;

  try {
    await deleteAccount(me.value.username, session.apiUrl);
    // A full load, so nothing of the account stays in memory.
    window.location.href = "/";
  } catch {
    deleteFailed.value = true;
    deleting.value = false;
  }
}

function retry() {
  window.location.reload();
}

useHead(() => ({ title: `${t("account.title")} | Gitkut` }));
</script>

<template>
  <AccountPage
    v-if="me"
    :me="me"
    :export-url="getAccountExportUrl(session.apiUrl)"
    :blocked="blocked ?? null"
    :unblocking="unblocking"
    :unblock-failed="unblockFailed"
    :deleting="deleting"
    :delete-failed="deleteFailed"
    :loading="signingOut"
    @unblock="unblock"
    @delete-account="removeAccount"
    @logout="signOut"
  />

  <GitkutNotice
    v-else
    alert
    :eyebrow="t('nav.profile')"
    :title="t('home.error.title')"
    :body="t('home.error.body')"
    @login="signIn"
  >
    <RetroButton @click="retry">
      <RotateCcw class="h-4 w-4" />
      {{ t("home.error.retry") }}
    </RetroButton>
  </GitkutNotice>
</template>
