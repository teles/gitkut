<script setup lang="ts">
import { Check, Copy } from "lucide-vue-next";
import { onBeforeUnmount, ref } from "vue";
import RetroButton from "../retro/RetroButton.vue";

const props = defineProps<{
  /** What to copy, worked out when the button is pressed. */
  text: () => string;
  label: string;
  copiedLabel: string;
  block?: boolean;
}>();

const copied = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

async function copy() {
  try {
    await navigator.clipboard.writeText(props.text());
  } catch {
    // Without clipboard access there is nothing to confirm.
    return;
  }

  copied.value = true;
  clearTimeout(timer);
  timer = setTimeout(() => {
    copied.value = false;
  }, 2000);
}

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <RetroButton variant="ghost" size="sm" :block="block" @click="copy">
    <component :is="copied ? Check : Copy" class="h-4 w-4" />
    <span aria-live="polite">{{ copied ? copiedLabel : label }}</span>
  </RetroButton>
</template>
