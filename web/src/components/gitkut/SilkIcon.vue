<script setup lang="ts">
// The small, soft icons of the 2000s web. They mark the social moments of
// Gitkut (scraps, friends, mood, fortune); buttons and controls keep Lucide.
// Always next to text that says the same thing, so they are decorative.
withDefaults(
  defineProps<{
    name:
      | "comments"
      | "email"
      | "group"
      | "heart"
      | "ice"
      | "newspaper"
      | "rainbow"
      | "smile";
    /** Pixels. The drawings use a 16px grid. */
    size?: 16 | 20 | 24 | 32;
  }>(),
  { size: 20 },
);
</script>

<template>
  <img
    class="shrink-0"
    :src="`/icons/silk/${name}.svg`"
    alt=""
    :width="size"
    :height="size"
  />
</template>
