<script setup lang="ts">
import { Star } from "lucide-vue-next";
import { useGitkutI18n } from "../../i18n";
import RetroCard from "../retro/RetroCard.vue";

const MAX = 3;

const { t } = useGitkutI18n();

const vibes = [
  {
    label: "devVibes.technical",
    filledIcon: "/dev-vibes/robot-filled.svg",
    emptyIcon: "/dev-vibes/robot-empty.svg",
    value: 1,
  },
  {
    label: "devVibes.creative",
    filledIcon: "/dev-vibes/bulb-filled.svg",
    emptyIcon: "/dev-vibes/bulb-empty.svg",
    value: 2,
  },
  {
    label: "devVibes.teamPlayer",
    filledIcon: "/dev-vibes/heart-filled.svg",
    emptyIcon: "/dev-vibes/heart-empty.svg",
    value: 2,
  },
] as const;
</script>

<template>
  <RetroCard :title="t('devVibes.title')">
    <template #icon>
      <Star class="h-5 w-5 text-gitkut-primary" fill="currentColor" />
    </template>

    <div class="space-y-2">
      <div
        v-for="vibe in vibes"
        :key="vibe.label"
        class="flex items-center justify-between rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-2 shadow-inset"
      >
        <span class="font-mono text-xs font-bold text-gitkut-muted">{{
          t(vibe.label)
        }}</span>
        <div
          class="flex gap-0.5"
          role="img"
          :aria-label="
            t('devVibes.level', { label: t(vibe.label), value: vibe.value, max: MAX })
          "
        >
          <img
            v-for="n in MAX"
            :key="n"
            :src="n <= vibe.value ? vibe.filledIcon : vibe.emptyIcon"
            alt=""
            class="h-5 w-5 object-contain drop-shadow-[0_1px_0_rgba(17,28,44,0.2)]"
          />
        </div>
      </div>
    </div>
  </RetroCard>
</template>
