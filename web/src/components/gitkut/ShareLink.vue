<script setup lang="ts">
import { Share2 } from "lucide-vue-next";
import { onMounted, ref } from "vue";
import { useGitkutI18n } from "../../i18n";
import RetroButton from "../retro/RetroButton.vue";
import CopyLinkButton from "./CopyLinkButton.vue";

// Two ways to pass a page on: the share menu of the device, where the browser
// has one, and copying the link, which works everywhere.
const props = defineProps<{
  /** The path to share, such as /teles. */
  path: string;
  /** The reader's own page: the message speaks for them. */
  mine?: boolean;
  /** What to say with the link instead. */
  message?: string;
  /** Makes sharing the main action of the place it is in. */
  prominent?: boolean;
}>();

const { t } = useGitkutI18n();
const canShare = ref(false);

onMounted(() => {
  canShare.value = typeof navigator.share === "function";
});

async function share() {
  try {
    await navigator.share({
      text: props.message ?? (props.mine ? t("share.mine") : undefined),
      url: `${window.location.origin}${props.path}`,
    });
  } catch {
    // Closing the menu ends up here too, and the link can still be copied.
  }
}
</script>

<template>
  <div class="space-y-2">
    <RetroButton
      v-if="canShare"
      :variant="prominent ? 'primary' : 'secondary'"
      :size="prominent ? 'md' : 'sm'"
      block
      @click="share"
    >
      <Share2 class="h-4 w-4" />
      {{ t("share.button") }}
    </RetroButton>
    <CopyLinkButton :path="path" block />
  </div>
</template>
