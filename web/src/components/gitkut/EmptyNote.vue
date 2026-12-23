<script setup lang="ts">
import SilkIcon from "./SilkIcon.vue";

// What a card says when it has nothing to show yet.
defineProps<{ icon: "comments" | "group" }>();
</script>

<template>
  <div
    class="flex flex-col items-center gap-2 rounded-lg border border-dashed border-gitkut-line p-4 text-center text-sm text-gitkut-muted"
  >
    <SilkIcon :name="icon" :size="32" />
    <div><slot /></div>
  </div>
</template>
