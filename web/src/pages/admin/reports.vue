<script setup lang="ts">
import ReportsPage from "../../components/gitkut/ReportsPage.vue";
import { useGitkutI18n } from "../../i18n";
import { getReports, resolveReport } from "../../services/gitkutApi";
import type { GitkutReport } from "../../types/gitkut";

const { t } = useGitkutI18n();
const session = useGitkutSession();
const { me, signingOut, signOut } = session;

await session.ready;

// The API is what keeps everyone else out; this only avoids an empty page.
if (!me.value?.moderator) {
  throw createError({ statusCode: 404, statusMessage: "Not Found", fatal: true });
}

const headers = useRequestHeaders(["cookie"]);
const request = useAsyncData("reports", () =>
  getReports({ apiUrl: session.apiUrl, headers }),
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

useHead(() => ({
  title: `${t("reports.title")} | Gitkut`,
  meta: [{ name: "robots", content: "noindex" }],
}));
</script>

<template>
  <ReportsPage
    v-if="me"
    :me="me"
    :reports="reports ?? []"
    :resolving="resolving"
    :failed="resolveFailed || Boolean(error)"
    :loading="signingOut"
    @resolve="resolve"
    @logout="signOut"
  />
</template>
