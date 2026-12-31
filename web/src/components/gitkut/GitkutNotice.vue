<script setup lang="ts">
import { RotateCcw } from "lucide-vue-next";
import { useGitkutI18n } from "../../i18n";
import type { GitkutMe } from "../../types/gitkut";
import RetroButton from "../retro/RetroButton.vue";
import DonutServer from "./DonutServer.vue";
import GitkutFooter from "./GitkutFooter.vue";
import GitkutTopbar from "./GitkutTopbar.vue";

// A whole page that only has something to say: not found, could not load.
withDefaults(
  defineProps<{
    eyebrow?: string;
    title: string;
    body: string;
    me?: GitkutMe | null;
    /** Something broke on our side. Says so to screen readers too. */
    alert?: boolean;
    /** There is nothing at this address. */
    missing?: boolean;
  }>(),
  {
    eyebrow: undefined,
    me: null,
    alert: false,
    missing: false,
  },
);

defineEmits<{
  login: [];
  logout: [];
}>();

const { t } = useGitkutI18n();

// Orkut's own words. They stay in English in every language: that is the joke.
const BAD_SERVER = "Bad, bad server. No donut for you.";

function reload() {
  window.location.reload();
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar :me="me" @login="$emit('login')" @logout="$emit('logout')" />

    <main class="mx-auto flex w-full max-w-3xl flex-grow items-center px-6 py-12">
      <section
        class="w-full rounded-lg border border-gitkut-lineSoft bg-white p-8 text-center shadow-retro"
        :role="alert ? 'alert' : undefined"
      >
        <DonutServer
          v-if="alert || missing"
          class="mb-6"
          :mood="alert ? 'guilty' : 'lost'"
        />
        <p
          v-if="eyebrow"
          class="font-mono text-xs font-bold uppercase tracking-[0.08em] text-gitkut-primary"
        >
          {{ eyebrow }}
        </p>
        <template v-if="alert">
          <h1 class="mt-2 text-3xl font-bold text-gitkut-ink" lang="en">
            {{ BAD_SERVER }}
          </h1>
          <p class="mt-4 font-bold text-gitkut-ink">{{ title }}</p>
        </template>
        <h1 v-else class="mt-2 text-3xl font-bold text-gitkut-ink">{{ title }}</h1>
        <p v-if="body" class="mt-3 text-sm leading-6 text-gitkut-muted">{{ body }}</p>
        <div
          v-if="$slots.default || alert"
          class="mt-6 flex flex-wrap justify-center gap-3"
        >
          <slot>
            <RetroButton v-if="alert" @click="reload">
              <RotateCcw class="h-4 w-4" />
              {{ t("home.error.retry") }}
            </RetroButton>
          </slot>
        </div>
      </section>
    </main>

    <GitkutFooter />
  </div>
</template>
