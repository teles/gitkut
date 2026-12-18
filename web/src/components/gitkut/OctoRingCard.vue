<script setup lang="ts">
import { ChevronLeft, ChevronRight, Home, Orbit } from "lucide-vue-next";
import { useGitkutI18n } from "../../i18n";
import RetroCard from "../retro/RetroCard.vue";

defineProps<{
  username: string;
}>();

const { t } = useGitkutI18n();
</script>

<template>
  <RetroCard :title="t('octoRing.title')" :eyebrow="t('octoRing.eyebrow')">
    <template #icon>
      <Orbit class="h-5 w-5 text-gitkut-primary" />
    </template>

    <div
      class="rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-3 text-center shadow-inset"
    >
      <p class="mb-3 text-sm text-gitkut-muted">
        {{ t("octoRing.body", { username }) }}
      </p>
      <div
        class="flex items-center justify-center gap-3 font-mono text-sm font-bold text-gitkut-primary"
      >
        <a class="inline-flex items-center gap-1 hover:underline" href="#">
          <ChevronLeft class="h-4 w-4" />
          {{ t("octoRing.prev") }}
        </a>
        <span class="text-gitkut-muted">|</span>
        <a class="inline-flex items-center gap-1 hover:underline" href="#">
          <Home class="h-4 w-4" />
          {{ t("octoRing.home") }}
        </a>
        <span class="text-gitkut-muted">|</span>
        <a class="inline-flex items-center gap-1 hover:underline" href="#">
          {{ t("octoRing.next") }}
          <ChevronRight class="h-4 w-4" />
        </a>
      </div>
    </div>
  </RetroCard>
</template>
