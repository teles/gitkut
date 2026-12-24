<script setup lang="ts">
import { RotateCcw } from "lucide-vue-next";
import GitkutNotice from "../../components/gitkut/GitkutNotice.vue";
import ReportsPage from "../../components/gitkut/ReportsPage.vue";
import RetroButton from "../../components/retro/RetroButton.vue";
import { useGitkutI18n } from "../../i18n";
import { getReports, resolveReport } from "../../services/gitkutApi";
import type { GitkutReport } from "../../types/gitkut";
import { sessionFailed } from "../../utils/session";

const { t } = useGitkutI18n();
const session = useGitkutSession();
const { me, error: sessionError, signingOut, signIn, signOut } = session;

await session.ready;

// No answer about who is signed in is not "not a moderator": a moderator
// gets to try again, instead of being told the page does not exist.
const loadFailed = computed(() => sessionFailed(me.value, sessionError.value));

// The API is what keeps everyone else out; this only avoids an empty page.
if (!loadFailed.value && !me.value?.moderator) {
  throw createError({ statusCode: 404, statusMessage: "Not Found", fatal: true });
}

const headers = useRequestHeaders(["cookie"]);
const request = useAsyncData("reports", () =>
  me.value ? getReports({ apiUrl: session.apiUrl, headers }) : Promise.resolve([]),
);

await request;

const { data: reports, error, refresh } = request;
const resolving = ref("");
const resolveFailed = ref(false);

async function resolve(report: GitkutReport, action: "remove" | "keep") {
  resolving.value = report.id;
  resolveFailed.value = false;

  try {
    await resolveReport(report, action, session.apiUrl);
    await refresh();
  } catch {
    resolveFailed.value = true;
  } finally {
    resolving.value = "";
  }
}

function retry() {
  window.location.reload();
}

useHead(() => ({
  title: `${t("reports.title")} | Gitkut`,
  meta: [{ name: "robots", content: "noindex" }],
}));
</script>

<template>
  <GitkutNotice
    v-if="loadFailed"
    alert
    :eyebrow="t('reports.title')"
    :title="t('page.error.title')"
    :body="t('home.error.body')"
    @login="signIn"
  >
    <RetroButton @click="retry">
      <RotateCcw class="h-4 w-4" />
      {{ t("home.error.retry") }}
    </RetroButton>
  </GitkutNotice>

  <ReportsPage
    v-else-if="me"
    :me="me"
    :reports="reports ?? []"
    :resolving="resolving"
    :failed="resolveFailed || Boolean(error)"
    :loading="signingOut"
    @resolve="resolve"
    @logout="signOut"
  />
</template>
