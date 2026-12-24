<script setup lang="ts">
import { RotateCcw } from "lucide-vue-next";
import { useGitkutI18n } from "../../i18n";
import type { FriendshipFailure } from "../../types/gitkut";
import RetroButton from "../retro/RetroButton.vue";

// Stands where being friends decides what the visitor may do, when asking
// about the friendship failed: saying "friends only" there could be a lie.
defineProps<{
  failure: FriendshipFailure;
  /** The other person's name. */
  name: string;
}>();

const { t } = useGitkutI18n();
</script>

<template>
  <div
    class="rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-4 text-sm text-gitkut-muted"
  >
    <div role="alert">
      <p class="font-bold">{{ t("friendship.loadError", { name }) }}</p>
      <p class="mt-1">{{ t("home.error.body") }}</p>
    </div>
    <RetroButton
      class="mt-3"
      variant="ghost"
      size="sm"
      :disabled="failure.busy"
      @click="failure.retry()"
    >
      <RotateCcw class="h-4 w-4" />
      {{ failure.busy ? t("friendship.working") : t("home.error.retry") }}
    </RetroButton>
  </div>
</template>
