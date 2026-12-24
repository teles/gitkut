<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import type { BlogPostSummary } from "../../utils/blog";
import { formatGitkutDate } from "../../utils/gitkutDisplay";

defineProps<{ post: BlogPostSummary }>();

const { t, locale } = useGitkutI18n();
</script>

<template>
  <p
    class="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-gitkut-muted"
  >
    <span class="text-gitkut-primary">{{ t(`blog.subject.${post.subject}`) }}</span>
    <time :datetime="post.date">{{ formatGitkutDate(post.date, locale) }}</time>
    <span
      v-if="post.draft"
      class="rounded border border-gitkut-yellowLine bg-gitkut-yellow px-1.5 text-[#554245]"
    >
      {{ t("blog.draft") }}
    </span>
  </p>
</template>
