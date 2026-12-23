<script setup lang="ts">
import { Check, Home, LogIn } from "lucide-vue-next";
import { useGitkutI18n } from "../../i18n";
import type { GitkutMe } from "../../types/gitkut";
import RetroButton from "../retro/RetroButton.vue";
import GitkutTopbar from "./GitkutTopbar.vue";
import LandingExample from "./LandingExample.vue";

withDefaults(
  defineProps<{
    me?: GitkutMe | null;
    loading?: boolean;
    loginFailed?: boolean;
  }>(),
  { me: null, loading: false, loginFailed: false },
);

defineEmits<{ login: []; logout: [] }>();

const { t } = useGitkutI18n();

const steps = [
  { title: "landing.how.signIn", body: "landing.how.signIn.body" },
  { title: "landing.how.edit", body: "landing.how.edit.body" },
  { title: "landing.how.share", body: "landing.how.share.body" },
] as const;
const promises = [
  "landing.noTricks.order",
  "landing.noTricks.feed",
  "landing.noTricks.real",
] as const;
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar
      :me="me"
      :loading="loading"
      @login="$emit('login')"
      @logout="$emit('logout')"
    />

    <main
      class="mx-auto flex w-full max-w-gitkut flex-grow flex-col gap-14 px-4 py-10 md:gap-20 md:px-6 md:py-16"
    >
      <section class="grid items-center gap-12 lg:grid-cols-2">
        <div class="flex flex-col items-start gap-5">
          <h1 class="text-5xl font-bold italic leading-none tracking-tight md:text-6xl">
            {{ t("landing.title") }}
          </h1>
          <p class="max-w-lg text-lg leading-8 text-gitkut-muted">
            {{ t("landing.lead") }}
          </p>
          <p
            v-if="loginFailed && !me"
            class="rounded-lg border border-gitkut-pink bg-gitkut-pinkSoft px-3 py-2 text-sm text-gitkut-primaryDark"
            role="alert"
          >
            {{ t("landing.loginError") }}
          </p>
          <RetroButton v-if="me" href="/dashboard">
            <Home class="h-4 w-4" />
            {{ t("landing.goHome") }}
          </RetroButton>
          <div v-else>
            <RetroButton :disabled="loading" @click="$emit('login')">
              <LogIn class="h-4 w-4" />
              {{ t("landing.cta") }}
            </RetroButton>
            <p class="mt-2 text-sm text-gitkut-muted">{{ t("landing.cta.hint") }}</p>
          </div>
        </div>

        <figure class="mx-auto w-full max-w-md">
          <LandingExample class="sm:rotate-2" />
          <figcaption class="mt-5 text-center text-sm text-gitkut-muted">
            {{ t("landing.example") }}
          </figcaption>
        </figure>
      </section>

      <section>
        <h2 class="text-2xl font-bold">{{ t("landing.how.title") }}</h2>
        <ol class="mt-4 grid gap-4 md:grid-cols-3">
          <li
            v-for="(step, index) in steps"
            :key="step.title"
            class="gitkut-card-frame p-5"
          >
            <h3 class="font-bold text-gitkut-primary">
              {{ index + 1 }}. {{ t(step.title) }}
            </h3>
            <p class="mt-2 text-sm leading-6 text-gitkut-muted">{{ t(step.body) }}</p>
          </li>
        </ol>
      </section>

      <section class="grid items-center gap-8 lg:grid-cols-2">
        <div>
          <h2 class="text-2xl font-bold">{{ t("landing.card.title") }}</h2>
          <p class="mt-3 max-w-md leading-7 text-gitkut-muted">
            {{ t("landing.card.body") }}
          </p>
        </div>
        <div
          class="mx-auto w-full max-w-md rounded-2xl rounded-br-sm border border-gitkut-line bg-white p-3 shadow-retro"
        >
          <p class="mb-3 px-1 text-sm">
            {{ t("landing.example.message") }}
            <span class="font-bold text-gitkut-primary">gitkut.com/octocat</span>
          </p>
          <LandingExample variant="card" />
        </div>
      </section>

      <section class="gitkut-card-frame p-6">
        <h2 class="text-2xl font-bold">{{ t("landing.noTricks.title") }}</h2>
        <ul class="mt-3 space-y-2">
          <li v-for="promise in promises" :key="promise" class="flex items-start gap-2">
            <Check class="mt-1 h-4 w-4 shrink-0 text-gitkut-primary" />
            {{ t(promise) }}
          </li>
        </ul>
      </section>

      <section
        v-if="!me"
        class="flex flex-col items-center gap-4 rounded-2xl border border-gitkut-line bg-gitkut-wash px-6 py-10 text-center"
      >
        <h2 class="text-2xl font-bold">{{ t("landing.final.title") }}</h2>
        <RetroButton :disabled="loading" @click="$emit('login')">
          <LogIn class="h-4 w-4" />
          {{ t("landing.cta") }}
        </RetroButton>
      </section>
    </main>

    <footer class="border-t border-gitkut-line bg-gitkut-cardSoft">
      <div
        class="mx-auto flex max-w-gitkut flex-col items-center justify-between gap-4 px-6 py-8 md:flex-row"
      >
        <span class="text-lg font-bold italic text-gitkut-primary">Gitkut</span>
        <span class="text-center text-sm text-gitkut-muted">
          &copy; 2026 Gitkut &mdash; {{ t("footer.tagline") }}
        </span>
      </div>
    </footer>
  </div>
</template>
