<script setup lang="ts">
import { Pencil } from "lucide-vue-next";

defineProps<{ href: string }>();
</script>

<template>
  <a
    class="gitkut-focus inline-flex items-center gap-1 rounded text-xs font-bold text-gitkut-primary hover:underline"
    :href="href"
  >
    <Pencil class="h-3.5 w-3.5" aria-hidden="true" />
    <slot />
  </a>
</template>
