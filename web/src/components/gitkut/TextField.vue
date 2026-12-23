<script setup lang="ts">
import { computed, useId } from "vue";
import { useGitkutI18n } from "../../i18n";
import { countCharacters } from "../../utils/scraps";

const props = withDefaults(
  defineProps<{
    label: string;
    max: number;
    hint?: string;
    placeholder?: string;
    multiline?: boolean;
    disabled?: boolean;
  }>(),
  { hint: "", placeholder: "", multiline: false, disabled: false },
);

const text = defineModel<string>({ required: true });
const { t } = useGitkutI18n();
const fieldId = useId();
const hintId = `${fieldId}-hint`;

const length = computed(() => countCharacters(text.value));
const tooLong = computed(() => length.value > props.max);
</script>

<template>
  <div>
    <div class="flex items-baseline justify-between gap-3">
      <label class="text-sm font-bold text-gitkut-ink" :for="fieldId">{{
        label
      }}</label>
      <span
        class="font-mono text-[11px] font-bold"
        :class="tooLong ? 'text-gitkut-primary' : 'text-gitkut-muted'"
      >
        {{ t("scraps.counter", { count: length, max }) }}
      </span>
    </div>

    <component
      :is="multiline ? 'textarea' : 'input'"
      :id="fieldId"
      :value="text"
      class="gitkut-focus mt-1 block w-full rounded-lg border bg-white px-3 py-2 text-sm leading-5 shadow-inset"
      :class="[
        tooLong ? 'border-gitkut-primary' : 'border-gitkut-line',
        multiline ? 'resize-y' : '',
      ]"
      :type="multiline ? undefined : 'text'"
      :rows="multiline ? 5 : undefined"
      :placeholder="placeholder"
      :disabled="disabled"
      :aria-invalid="tooLong || undefined"
      :aria-describedby="hint ? hintId : undefined"
      @input="text = ($event.target as HTMLInputElement).value"
    />

    <div class="mt-1 flex flex-wrap items-center justify-between gap-2">
      <p v-if="hint" :id="hintId" class="text-xs text-gitkut-muted">{{ hint }}</p>
      <slot name="action" />
    </div>
  </div>
</template>
