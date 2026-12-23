<script setup lang="ts">
import { BookOpen } from "lucide-vue-next";
import { onBeforeUnmount, onMounted, ref, useId } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutReadme } from "../../types/gitkut";
import { readmeRepoUrl } from "../../utils/readme";
import RetroCard from "../retro/RetroCard.vue";
import ReadmeContent from "./ReadmeContent";

// The README of the owner's .gitkut repository. A long one starts folded, so
// it does not push the scraps far down the page.
defineProps<{ readme: GitkutReadme; username: string }>();

const { t } = useGitkutI18n();
const contentId = useId();
const box = ref<HTMLElement | null>(null);
const content = ref<HTMLElement | null>(null);
const expanded = ref(false);
const overflows = ref(false);
let observer: ResizeObserver | null = null;

function measure() {
  if (box.value && content.value && !expanded.value) {
    overflows.value = content.value.offsetHeight > box.value.clientHeight + 1;
  }
}

// Images change the height as they arrive.
onMounted(() => {
  measure();
  observer = new ResizeObserver(measure);

  if (content.value) {
    observer.observe(content.value);
  }
});
onBeforeUnmount(() => observer?.disconnect());

// Someone moving with the keyboard must see where they are.
function reveal(event: FocusEvent) {
  if (overflows.value && (event.target as HTMLElement).matches(":focus-visible")) {
    expanded.value = true;
  }
}
</script>

<template>
  <RetroCard :title="t('readmeCard.title')">
    <template #icon>
      <BookOpen class="h-5 w-5 text-gitkut-primary" />
    </template>
    <template #actions>
      <a
        class="text-xs font-bold text-gitkut-primary hover:underline"
        :href="readmeRepoUrl(username)"
        target="_blank"
        rel="noreferrer"
      >
        {{ t("readmeCard.open") }}
      </a>
    </template>

    <div
      :id="contentId"
      ref="box"
      class="relative overflow-hidden"
      :class="{ 'max-h-80': !expanded }"
      @focusin="reveal"
    >
      <div ref="content" class="flow-root [&>div>:first-child]:mt-0">
        <ReadmeContent :nodes="readme.nodes" />
        <p v-if="readme.truncated" class="mt-3 text-sm text-gitkut-muted">
          {{ t("readmeCard.truncated") }}
        </p>
      </div>
      <div
        v-if="overflows && !expanded"
        class="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent"
      />
    </div>
    <button
      v-if="overflows"
      class="gitkut-focus mt-2 rounded text-sm font-bold text-gitkut-primary hover:underline"
      type="button"
      :aria-expanded="expanded"
      :aria-controls="contentId"
      @click="expanded = !expanded"
    >
      {{ expanded ? t("readmeCard.less") : t("readmeCard.more") }}
    </button>
  </RetroCard>
</template>
