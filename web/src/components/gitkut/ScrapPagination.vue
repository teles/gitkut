<script setup lang="ts">
import { computed } from "vue";
import { useGitkutI18n } from "../../i18n";
import { scrapbookPath, showingRange, totalPages } from "../../utils/scraps";

const props = withDefaults(
  defineProps<{
    slug: string;
    page: number;
    pageSize: number;
    total: number;
    /** The address of a page of the list; the scrapbook's by default. */
    pathFor?: (slug: string, page?: number) => string;
  }>(),
  { pathFor: scrapbookPath },
);

const { t } = useGitkutI18n();

const pages = computed(() => totalPages(props.total, props.pageSize));
const range = computed(() => showingRange(props.page, props.pageSize, props.total));
const hasPrevious = computed(() => props.page > 1);
const hasNext = computed(() => props.page < pages.value);
// A page past the last one steps back to the last one that exists.
const previousPage = computed(() => Math.min(props.page - 1, pages.value));
</script>

<template>
  <nav
    v-if="total > 0"
    class="flex flex-col items-center gap-1 border-t border-gitkut-lineSoft pt-4 font-mono text-xs font-bold text-gitkut-muted"
    :aria-label="t('pagination.label')"
  >
    <p
      v-if="pages > 1 || page > 1"
      class="flex flex-wrap items-center justify-center gap-x-2"
    >
      <template v-if="hasPrevious">
        <a class="text-gitkut-primary hover:underline" :href="pathFor(slug)">
          {{ t("pagination.first") }}
        </a>
        <span aria-hidden="true">|</span>
        <a
          class="text-gitkut-primary hover:underline"
          rel="prev"
          :href="pathFor(slug, previousPage)"
        >
          {{ t("pagination.previous") }}
        </a>
        <span aria-hidden="true">|</span>
      </template>

      <span aria-current="page">{{ t("pagination.page", { page, pages }) }}</span>

      <template v-if="hasNext">
        <span aria-hidden="true">|</span>
        <a
          class="text-gitkut-primary hover:underline"
          rel="next"
          :href="pathFor(slug, page + 1)"
        >
          {{ t("pagination.next") }}
        </a>
        <span aria-hidden="true">|</span>
        <a class="text-gitkut-primary hover:underline" :href="pathFor(slug, pages)">
          {{ t("pagination.last") }}
        </a>
      </template>
    </p>

    <p v-if="range.from > 0" class="font-sans font-normal">
      {{ t("pagination.showing", { from: range.from, to: range.to, total }) }}
    </p>
  </nav>
</template>
