<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import type { ComplimentsControl } from "../../types/gitkut";
import {
  chooseLevel,
  COMPLIMENT_LEVELS,
  COMPLIMENTS,
  isComplimentLevel,
  type ComplimentLevel,
  type ComplimentName,
} from "../../utils/compliments";
import RetroCard from "../retro/RetroCard.vue";
import SilkIcon from "./SilkIcon.vue";

// Only for friends: the page hands it over when the two are.
const props = defineProps<{ control: ComplimentsControl; name: string }>();

const { t } = useGitkutI18n();

function choose(quality: ComplimentName, level: ComplimentLevel) {
  void props.control.give(chooseLevel(props.control.given, quality, level));
}

function levelText(quality: ComplimentName): string {
  const level = props.control.given[quality];

  return t(`compliments.${quality}.${isComplimentLevel(level) ? level : 1}`);
}
</script>

<template>
  <RetroCard>
    <h2 class="text-lg font-bold">{{ t("compliments.leave") }}</h2>

    <div class="mt-3 space-y-4">
      <div
        v-for="quality in COMPLIMENTS"
        :key="quality.name"
        role="group"
        :aria-label="t(`compliments.${quality.name}.1`)"
      >
        <div class="flex flex-wrap items-center gap-x-2">
          <div class="-ml-1.5 flex shrink-0">
            <button
              v-for="level in COMPLIMENT_LEVELS"
              :key="level"
              type="button"
              class="gitkut-focus rounded p-1.5 transition hover:bg-gitkut-cardSoft disabled:cursor-wait"
              :class="
                level <= control.given[quality.name]
                  ? ''
                  : 'opacity-30 grayscale hover:opacity-70'
              "
              :aria-label="t(`compliments.${quality.name}.${level}`)"
              :aria-pressed="level === control.given[quality.name]"
              :title="t(`compliments.${quality.name}.${level}`)"
              :disabled="control.busy"
              @click="choose(quality.name, level)"
            >
              <SilkIcon :name="quality.icon" />
            </button>
          </div>
          <span
            class="text-sm"
            :class="
              control.given[quality.name]
                ? 'font-bold text-gitkut-ink'
                : 'text-gitkut-muted'
            "
          >
            {{ levelText(quality.name) }}
          </span>
        </div>
        <p class="text-xs text-gitkut-muted">
          {{ t(`compliments.${quality.name}.about`) }}
        </p>
      </div>
    </div>

    <p class="mt-4 text-xs leading-5 text-gitkut-muted">
      {{ t("compliments.hint", { name }) }}
    </p>
    <p v-if="control.error" class="mt-2 text-sm text-gitkut-primaryDark" role="alert">
      {{ control.error }}
    </p>
  </RetroCard>
</template>
