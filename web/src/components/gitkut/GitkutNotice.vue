<script setup lang="ts">
import type { GitkutMe } from "../../types/gitkut";
import GitkutTopbar from "./GitkutTopbar.vue";

// A whole page that only has something to say: not found, could not load.
withDefaults(
  defineProps<{
    eyebrow: string;
    title: string;
    body: string;
    me?: GitkutMe | null;
    /** Announce it as a problem to screen readers. */
    alert?: boolean;
  }>(),
  {
    me: null,
    alert: false,
  },
);

defineEmits<{
  login: [];
  logout: [];
}>();
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar :me="me" @login="$emit('login')" @logout="$emit('logout')" />

    <main class="mx-auto flex w-full max-w-3xl flex-grow items-center px-6 py-12">
      <section
        class="w-full rounded-lg border border-gitkut-lineSoft bg-white p-8 text-center shadow-retro"
        :role="alert ? 'alert' : undefined"
      >
        <p
          class="font-mono text-xs font-bold uppercase tracking-[0.08em] text-gitkut-primary"
        >
          {{ eyebrow }}
        </p>
        <h1 class="mt-2 text-3xl font-bold text-gitkut-ink">{{ title }}</h1>
        <p class="mt-3 text-sm leading-6 text-gitkut-muted">{{ body }}</p>
        <div v-if="$slots.default" class="mt-6">
          <slot />
        </div>
      </section>
    </main>
  </div>
</template>
