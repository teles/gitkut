<script setup lang="ts">
import { BookOpen, ExternalLink } from "lucide-vue-next";
import { useGitkutI18n } from "../../i18n";
import { NEW_README_REPO_URL, readmeRepoUrl } from "../../utils/readme";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";

// How someone gets a README on their page. It is written on GitHub, not here.
defineProps<{
  username: string;
  /** They have one, and it is on their page. */
  exists: boolean;
}>();

const { t } = useGitkutI18n();
</script>

<template>
  <RetroCard :title="t('readmeSetup.title')">
    <template #icon>
      <BookOpen class="h-5 w-5 text-gitkut-primary" />
    </template>
    <p class="text-sm leading-6 text-gitkut-muted">
      {{ exists ? t("readmeSetup.exists") : t("readmeSetup.body") }}
    </p>
    <p class="mt-1 text-xs text-gitkut-muted">{{ t("readmeSetup.delay") }}</p>
    <div class="mt-3">
      <RetroButton
        variant="secondary"
        size="sm"
        :href="exists ? readmeRepoUrl(username) : NEW_README_REPO_URL"
        target="_blank"
        rel="noreferrer"
      >
        <ExternalLink class="h-4 w-4" />
        {{ exists ? t("readmeSetup.edit") : t("readmeSetup.create") }}
      </RetroButton>
    </div>
  </RetroCard>
</template>
