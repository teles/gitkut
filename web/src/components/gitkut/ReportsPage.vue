<script setup lang="ts">
import { Flag } from "lucide-vue-next";
import { useGitkutI18n } from "../../i18n";
import type { GitkutMe, GitkutReport } from "../../types/gitkut";
import { formatGitkutDate } from "../../utils/gitkutDisplay";
import { ACCOUNT_PATH } from "../../utils/profileEditor";
import { scrapbookPath } from "../../utils/scraps";
import { testimonialsPath } from "../../utils/testimonials";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";
import GitkutFooter from "./GitkutFooter.vue";
import GitkutTopbar from "./GitkutTopbar.vue";

// Where moderators look at the scraps, testimonials and news people reported.
withDefaults(
  defineProps<{
    me: GitkutMe;
    reports: GitkutReport[];
    /** The id of what is being decided on right now. */
    resolving?: string;
    failed?: boolean;
    loading?: boolean;
  }>(),
  { resolving: "", failed: false, loading: false },
);

defineEmits<{
  resolve: [report: GitkutReport, action: "remove" | "keep"];
  logout: [];
}>();

const { t, locale } = useGitkutI18n();
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar :me="me" :loading="loading" @logout="$emit('logout')" />

    <main class="mx-auto w-full max-w-3xl space-y-4 px-4 py-5 md:px-6">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h1 class="text-2xl font-bold">{{ t("reports.title") }}</h1>
        <a
          class="text-sm font-bold text-gitkut-primary hover:underline"
          :href="ACCOUNT_PATH"
        >
          {{ t("account.title") }}
        </a>
      </div>

      <p v-if="failed" class="text-sm text-gitkut-primaryDark" role="alert">
        {{ t("friendship.error.generic") }}
      </p>

      <RetroCard v-if="!reports.length">
        <p class="text-sm text-gitkut-muted">{{ t("reports.none") }}</p>
      </RetroCard>

      <RetroCard v-for="report in reports" :key="`${report.id}-${report.message}`">
        <template #icon><Flag class="h-5 w-5 text-gitkut-primary" /></template>
        <template #header>
          <h2 class="min-w-0 flex-1 text-sm font-bold">
            {{ report.reasons.map((reason) => t(`report.${reason}`)).join(", ") }}
            <span class="font-normal text-gitkut-muted">
              · {{ t("reports.count", { count: report.reports }) }} ·
              {{ formatGitkutDate(report.firstReportedAt, locale) }}
            </span>
          </h2>
        </template>
        <p
          class="whitespace-pre-line break-words rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-3 text-sm"
        >
          {{ report.message }}
        </p>
        <p class="mt-2 text-xs text-gitkut-muted">
          {{
            t(report.kind === "news" ? "reports.whereNews" : "reports.where", {
              name: report.authorUsername ? `@${report.authorUsername}` : "?",
              slug: report.pageSlug,
            })
          }}
          <!-- News shows on no page: the text above is all there is to see. -->
          <a
            v-if="report.kind !== 'news'"
            class="font-bold text-gitkut-primary hover:underline"
            :href="
              report.kind === 'scrap'
                ? scrapbookPath(report.pageSlug)
                : testimonialsPath(report.pageSlug)
            "
          >
            {{ t("scraps.seeIt") }}
          </a>
        </p>
        <div class="mt-3 flex flex-wrap items-center gap-2">
          <template v-if="report.deleted">
            <span class="text-xs font-bold">{{ t("reports.deleted") }}</span>
            <RetroButton
              variant="ghost"
              size="sm"
              :disabled="resolving !== ''"
              @click="$emit('resolve', report, 'keep')"
            >
              {{ t("reports.close") }}
            </RetroButton>
          </template>
          <template v-else>
            <RetroButton
              size="sm"
              :disabled="resolving !== ''"
              @click="$emit('resolve', report, 'remove')"
            >
              {{ t("reports.remove") }}
            </RetroButton>
            <RetroButton
              variant="ghost"
              size="sm"
              :disabled="resolving !== ''"
              @click="$emit('resolve', report, 'keep')"
            >
              {{ t("reports.keep") }}
            </RetroButton>
          </template>
        </div>
      </RetroCard>
    </main>
    <GitkutFooter />
  </div>
</template>
