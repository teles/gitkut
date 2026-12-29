<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";

// A side column that stays in sight while the page scrolls, on screens wide
// enough to have columns. One taller than the screen scrolls to its end before
// it stops, so nothing in it is ever out of reach.
const column = ref<HTMLElement | null>(null);
const height = ref(0);
let observer: ResizeObserver | null = null;

onMounted(() => {
  observer = new ResizeObserver(() => {
    height.value = column.value?.offsetHeight ?? 0;
  });

  if (column.value) {
    observer.observe(column.value);
  }
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <aside
    ref="column"
    class="lg:sticky lg:top-[min(5.25rem,calc(100vh_-_var(--column-height)_-_1.25rem))] lg:self-start"
    :style="{ '--column-height': `${height}px` }"
  >
    <slot />
  </aside>
</template>
