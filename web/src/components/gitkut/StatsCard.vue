<script setup lang="ts">
import { BarChart3 } from "lucide-vue-next";
import { useGitkutI18n } from "../../i18n";
import type { GitkutRepoStats, GitkutUser } from "../../types/gitkut";
import { formatCompactNumber } from "../../utils/gitkutDisplay";
import RetroCard from "../retro/RetroCard.vue";
import RetroStat from "../retro/RetroStat.vue";

defineProps<{
  user: GitkutUser;
  /** Null when GitHub did not answer: the totals are left out, not zeroed. */
  repoStats: GitkutRepoStats | null;
}>();

const { t, locale } = useGitkutI18n();
const compact = (value: number) => formatCompactNumber(value, locale.value);
</script>

<template>
  <RetroCard :title="t('stats.title')" :eyebrow="t('stats.eyebrow')">
    <template #icon>
      <BarChart3 class="h-5 w-5 text-gitkut-primary" />
    </template>

    <div class="grid grid-cols-2 gap-3">
      <RetroStat :label="t('stats.followers')" :value="compact(user.followers)" />
      <RetroStat :label="t('stats.following')" :value="compact(user.following)" />
      <RetroStat :label="t('stats.repos')" :value="compact(user.publicRepos)" />
      <RetroStat
        v-if="repoStats"
        :label="t('stats.stars')"
        :value="compact(repoStats.stars)"
      />
    </div>
    <div
      v-if="repoStats"
      class="mt-3 flex items-center justify-between rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-3 shadow-inset"
    >
      <span class="font-mono text-xs font-bold text-gitkut-muted">
        {{ t("stats.mainLanguage") }}
      </span>
      <strong class="text-sm text-gitkut-primary">{{
        repoStats.mainLanguage ?? t("stats.noLanguage")
      }}</strong>
    </div>
  </RetroCard>
</template>
