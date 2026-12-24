<script setup lang="ts">
import { computed } from "vue";
import { useGitkutI18n } from "../../i18n";
import { describeLinks, shortAddress } from "../../utils/links";
import LinkIcon from "./LinkIcon.vue";

// Where else to find someone.
const props = defineProps<{ links: string[] }>();

const { t } = useGitkutI18n();
const shown = computed(() => describeLinks(props.links));
</script>

<template>
  <ul
    v-if="shown.length"
    class="space-y-2 text-sm text-gitkut-muted"
    :aria-label="t('links.title')"
  >
    <li v-for="link in shown" :key="link.href" class="flex items-center gap-2">
      <LinkIcon :path="link.icon" />
      <!-- "me" is how other sites check that both pages are the same person's. -->
      <a
        class="gitkut-focus min-w-0 break-all rounded hover:text-gitkut-primary hover:underline"
        :href="link.href"
        :title="shortAddress(link.href)"
        target="_blank"
        rel="me ugc nofollow noopener noreferrer"
      >
        {{ link.label }}
      </a>
    </li>
  </ul>
</template>
