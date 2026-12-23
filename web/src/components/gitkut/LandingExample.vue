<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import RetroAvatar from "../retro/RetroAvatar.vue";
import RetroBadge from "../retro/RetroBadge.vue";
import SilkIcon from "./SilkIcon.vue";

// A made-up page for GitHub's own mascot, so no real person is on show.
withDefaults(
  defineProps<{
    /** The whole page in miniature, or the card a shared link gets. */
    variant?: "page" | "card";
  }>(),
  { variant: "page" },
);

const { t } = useGitkutI18n();
const AVATAR = "https://avatars.githubusercontent.com/u/583231?v=4";
</script>

<template>
  <div
    v-if="variant === 'page'"
    class="space-y-4 rounded-2xl border border-gitkut-line bg-white p-5 shadow-retro"
  >
    <div class="flex items-center gap-4">
      <RetroAvatar :src="AVATAR" alt="" name="Octocat" size="md" />
      <div class="min-w-0 flex-1">
        <p class="text-xl font-bold leading-6">Octocat</p>
        <p class="text-sm text-gitkut-muted">@octocat</p>
        <p
          class="mt-2 flex items-center gap-2 rounded-lg border border-gitkut-yellowLine bg-gitkut-yellow px-3 py-1.5 text-sm font-bold text-[#554245]"
        >
          <SilkIcon name="smile" />
          {{ t("profile.mood", { mood: t("landing.example.mood") }) }}
        </p>
      </div>
    </div>

    <div class="border-t border-gitkut-lineSoft pt-3">
      <p class="text-sm font-bold">{{ t("repos.title") }}</p>
      <div class="mt-2 grid grid-cols-2 gap-2">
        <div class="rounded-lg border border-gitkut-line bg-gitkut-bg p-3">
          <p class="font-mono text-xs font-bold text-gitkut-primary">Hello-World</p>
          <p class="mt-1 text-xs text-gitkut-muted">
            {{ t("landing.example.repo1") }}
          </p>
        </div>
        <div class="rounded-lg border border-gitkut-line bg-gitkut-bg p-3">
          <p class="font-mono text-xs font-bold text-gitkut-primary">Spoon-Knife</p>
          <p class="mt-1 text-xs text-gitkut-muted">
            {{ t("landing.example.repo2") }}
          </p>
        </div>
      </div>
    </div>

    <div class="border-t border-gitkut-lineSoft pt-3">
      <p class="text-sm font-bold">{{ t("scraps.recentTitle") }}</p>
      <div class="mt-2 rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-3">
        <p class="text-xs font-bold text-gitkut-primary">Mona</p>
        <p class="mt-1 text-sm">{{ t("landing.example.scrap") }}</p>
      </div>
    </div>
  </div>

  <div v-else class="overflow-hidden rounded-xl border border-gitkut-line bg-gitkut-bg">
    <div class="flex items-center gap-4 p-4">
      <RetroAvatar :src="AVATAR" alt="" name="Octocat" size="md" />
      <div class="min-w-0">
        <p class="text-2xl font-bold leading-7">Octocat</p>
        <p class="text-sm font-bold text-gitkut-muted">@octocat</p>
        <p
          class="mt-2 inline-block rounded-md border border-gitkut-yellowLine bg-gitkut-yellow px-2 py-1 text-xs font-bold text-[#554245]"
        >
          {{ t("profile.mood", { mood: t("landing.example.mood") }) }}
        </p>
        <div class="mt-2 flex flex-wrap gap-1.5">
          <RetroBadge tone="blue">Hello-World</RetroBadge>
          <RetroBadge tone="blue">Spoon-Knife</RetroBadge>
        </div>
      </div>
    </div>
    <div
      class="flex items-center justify-between gap-3 bg-gitkut-primary px-4 py-2 text-xs font-bold text-white"
    >
      <span class="text-lg italic">Gitkut</span>
      <span class="text-right">{{ t("landing.card.invite") }}</span>
    </div>
  </div>
</template>
