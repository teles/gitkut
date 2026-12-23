<script setup lang="ts">
import { computed } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutCompliments } from "../../types/gitkut";
import { shownCompliments } from "../../utils/compliments";
import SilkIcon from "./SilkIcon.vue";

// What friends think of someone, as on Orkut: one to three icons for each
// quality. A quality nobody spoke of does not show, so nobody has an empty row.
const props = defineProps<{ compliments: GitkutCompliments }>();

const { t } = useGitkutI18n();
const shown = computed(() => shownCompliments(props.compliments));
</script>

<template>
  <ul v-if="shown.length" class="space-y-1.5" :aria-label="t('compliments.title')">
    <li
      v-for="{ name, icon, level } in shown"
      :key="name"
      class="flex items-center gap-2 text-sm font-bold text-gitkut-ink"
    >
      <span class="flex w-[52px] shrink-0 gap-0.5">
        <SilkIcon v-for="index in level" :key="index" :name="icon" :size="16" />
      </span>
      <span class="min-w-0 break-words">{{ t(`compliments.${name}.${level}`) }}</span>
    </li>
  </ul>
</template>
