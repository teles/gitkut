<script setup lang="ts">
import { BarChart3 } from "lucide-vue-next";
import { computed } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutRepo, GitkutUser } from "../../types/gitkut";
import {
  formatCompactNumber,
  getPrimaryLanguage,
  getTotalForks,
  getTotalStars,
} from "../../utils/gitkutDisplay";
import RetroCard from "../retro/RetroCard.vue";
import RetroStat from "../retro/RetroStat.vue";

const props = defineProps<{
  user: GitkutUser;
  repos: GitkutRepo[];
}>();

const { t, locale } = useGitkutI18n();
const totalStars = computed(() => getTotalStars(props.repos));
const totalForks = computed(() => getTotalForks(props.repos));
const primaryLanguage = computed(
  () => getPrimaryLanguage(props.repos) ?? t("stats.noLanguage"),
);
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
      <RetroStat :label="t('stats.stars')" :value="compact(totalStars)" />
    </div>
    <div
      class="mt-3 flex items-center justify-between rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-3 shadow-inset"
    >
      <span class="font-mono text-xs font-bold text-gitkut-muted">
        {{ t("stats.mainLanguage") }}
      </span>
      <strong class="text-sm text-gitkut-primary">{{ primaryLanguage }}</strong>
    </div>
    <div
      class="mt-2 flex items-center justify-between rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-3 shadow-inset"
    >
      <span class="font-mono text-xs font-bold text-gitkut-muted">
        {{ t("stats.forks") }}
      </span>
      <strong class="text-sm text-gitkut-primary">{{ compact(totalForks) }}</strong>
    </div>
  </RetroCard>
</template>
