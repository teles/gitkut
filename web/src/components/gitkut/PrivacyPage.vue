<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import type { GitkutMe } from "../../types/gitkut";
import { ACCOUNT_PATH } from "../../utils/profileEditor";
import GitkutFooter from "./GitkutFooter.vue";
import GitkutTopbar from "./GitkutTopbar.vue";

withDefaults(defineProps<{ me?: GitkutMe | null; loading?: boolean }>(), {
  me: null,
  loading: false,
});

defineEmits<{ login: []; logout: [] }>();

const { t } = useGitkutI18n();

// When the code starts to keep or share something else, this page changes too.
const sections = [
  {
    title: "privacy.github",
    items: ["privacy.github.reads", "privacy.github.never", "privacy.github.token"],
  },
  {
    title: "privacy.keeps",
    items: [
      "privacy.keeps.github",
      "privacy.keeps.page",
      "privacy.keeps.social",
      "privacy.keeps.news",
      "privacy.keeps.erased",
      "privacy.keeps.invites",
      "privacy.keeps.session",
    ],
  },
  {
    title: "privacy.who",
    items: [
      "privacy.who.everyone",
      "privacy.who.friends",
      "privacy.who.you",
      "privacy.who.admin",
    ],
  },
  {
    title: "privacy.others",
    items: [
      "privacy.others.cloudflare",
      "privacy.others.github",
      "privacy.others.none",
    ],
  },
  {
    title: "privacy.leave",
    items: ["privacy.leave.export", "privacy.leave.delete", "privacy.leave.traces"],
  },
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

    <main class="mx-auto w-full max-w-3xl flex-grow px-4 py-8 md:px-6">
      <h1 class="text-3xl font-bold">{{ t("privacy.title") }}</h1>
      <p class="mt-3 text-lg leading-8 text-gitkut-muted">{{ t("privacy.lead") }}</p>

      <section
        v-for="section in sections"
        :key="section.title"
        class="gitkut-card-frame mt-5 p-5"
      >
        <h2 class="text-xl font-bold">{{ t(section.title) }}</h2>
        <ul class="mt-3 list-disc space-y-2 pl-5 leading-7">
          <li v-for="item in section.items" :key="item">{{ t(item) }}</li>
        </ul>
        <a
          v-if="section.title === 'privacy.leave' && me"
          class="mt-3 inline-block font-bold text-gitkut-primary hover:underline"
          :href="ACCOUNT_PATH"
        >
          {{ t("account.title") }}
        </a>
      </section>

      <p class="mt-5 text-sm leading-6 text-gitkut-muted">
        {{ t("privacy.contact") }}
        <a
          class="font-bold text-gitkut-primary hover:underline"
          href="https://github.com/teles/gitkut"
          target="_blank"
          rel="noreferrer"
          >github.com/teles/gitkut</a
        >
      </p>
      <p class="mt-1 text-sm text-gitkut-muted">{{ t("privacy.updated") }}</p>
    </main>
    <GitkutFooter />
  </div>
</template>
