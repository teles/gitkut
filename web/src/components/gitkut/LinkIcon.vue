<script setup lang="ts">
import { Globe } from "lucide-vue-next";

// The drawing of a known site, or a globe for any other.
defineProps<{ path: string | null }>();
</script>

<template>
  <svg
    v-if="path"
    class="h-4 w-4 shrink-0"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path :d="path" />
  </svg>
  <Globe v-else class="h-4 w-4 shrink-0" aria-hidden="true" />
</template>
