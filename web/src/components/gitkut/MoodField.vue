<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import { PROFILE_LIMITS } from "../../utils/profileEditor";
import TextField from "./TextField.vue";

defineProps<{ disabled?: boolean }>();

const mood = defineModel<string>({ required: true });
const { t } = useGitkutI18n();

const MOODS = [
  "editProfile.mood.1",
  "editProfile.mood.2",
  "editProfile.mood.3",
  "editProfile.mood.4",
  "editProfile.mood.5",
  "editProfile.mood.6",
] as const;
</script>

<template>
  <div>
    <TextField
      v-model="mood"
      :label="t('editProfile.mood')"
      :hint="t('editProfile.mood.hint')"
      :max="PROFILE_LIMITS.mood"
      :disabled="disabled"
    />
    <div
      class="mt-2 flex flex-wrap gap-2"
      role="group"
      :aria-label="t('editProfile.mood.suggestions')"
    >
      <button
        v-for="suggestion in MOODS"
        :key="suggestion"
        class="gitkut-focus rounded-full border px-3 py-1 text-xs font-bold"
        :class="
          mood === t(suggestion)
            ? 'border-gitkut-primaryDark bg-gitkut-primary text-white'
            : 'border-gitkut-line bg-gitkut-bluePill text-gitkut-ink hover:border-gitkut-pink'
        "
        type="button"
        :aria-pressed="mood === t(suggestion)"
        :disabled="disabled"
        @click="mood = t(suggestion)"
      >
        {{ t(suggestion) }}
      </button>
    </div>
  </div>
</template>
