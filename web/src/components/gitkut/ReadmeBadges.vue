<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import { badgeMarkdown, badgeUrl, type BadgeFile } from "../../utils/share";
import RetroCard from "../retro/RetroCard.vue";
import CopyButton from "./CopyButton.vue";

// Two badges that bring the readers of a GitHub README to someone's page.
defineProps<{
  apiUrl: string;
  slug: string;
  /** Changes when the profile does, so the preview is not an old copy. */
  version: number;
}>();

const { t } = useGitkutI18n();
const BADGES = [
  { file: "badge-card.svg", label: "readme.card" },
  { file: "badge.svg", label: "readme.small" },
] as const satisfies readonly { file: BadgeFile; label: string }[];
</script>

<template>
  <RetroCard :title="t('readme.title')">
    <p class="text-sm text-gitkut-muted">{{ t("readme.hint") }}</p>
    <ul class="mt-4 space-y-4">
      <li v-for="badge in BADGES" :key="badge.file" class="space-y-2">
        <div
          class="flex justify-center rounded-lg border border-dashed border-gitkut-line bg-white p-3"
        >
          <img
            class="h-auto max-w-full"
            :src="`${badgeUrl(apiUrl, slug, badge.file)}?v=${version}`"
            :alt="t(badge.label)"
          />
        </div>
        <CopyButton
          block
          :text="() => badgeMarkdown(apiUrl, slug, badge.file, t('readme.alt'))"
          :label="t('readme.copy', { name: t(badge.label) })"
          :copied-label="t('readme.copied')"
        />
      </li>
    </ul>
  </RetroCard>
</template>
