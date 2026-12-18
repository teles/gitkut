<script setup lang="ts">
import { Check, Copy } from "lucide-vue-next";
import { onBeforeUnmount, ref } from "vue";
import { useGitkutI18n } from "../../i18n";
import RetroButton from "../retro/RetroButton.vue";

const props = withDefaults(
  defineProps<{
    /** The path to copy, such as /teles. The site's address is added to it. */
    path: string;
    block?: boolean;
  }>(),
  {
    block: false,
  },
);

const { t } = useGitkutI18n();
const copied = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

async function copy() {
  try {
    await navigator.clipboard.writeText(`${window.location.origin}${props.path}`);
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
    <span aria-live="polite">
      {{ copied ? t("profile.linkCopied") : t("profile.copyLink") }}
    </span>
  </RetroButton>
</template>
