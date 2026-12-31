<script setup lang="ts">
import type { NuxtError } from "#app";
import { House, RotateCcw } from "lucide-vue-next";
import GitkutNotice from "./components/gitkut/GitkutNotice.vue";
import RetroButton from "./components/retro/RetroButton.vue";
import { useGitkutI18n } from "./i18n";

// What shows when no page could: an address that leads nowhere, or a failure
// nobody handled.
const props = defineProps<{ error: NuxtError }>();

const { t } = useGitkutI18n();
const { me, ready, signIn, signOut } = useGitkutSession();

await ready;

const missing = computed(() => props.error.statusCode === 404);

function reload() {
  window.location.reload();
}

useHead(() => ({
  title: `${missing.value ? t("errorPage.missing") : t("page.error.title")} | Gitkut`,
}));
</script>

<template>
  <GitkutNotice
    :me="me"
    :alert="!missing"
    :missing="missing"
    :title="missing ? t('errorPage.missing') : t('errorPage.broken')"
    :body="missing ? t('errorPage.missing.body') : t('errorPage.broken.body')"
    @login="signIn"
    @logout="signOut"
  >
    <RetroButton v-if="!missing" @click="reload">
      <RotateCcw class="h-4 w-4" />
      {{ t("home.error.retry") }}
    </RetroButton>
    <!-- A full load, which also leaves the error behind. -->
    <RetroButton href="/" :variant="missing ? 'primary' : 'secondary'">
      <House class="h-4 w-4" />
      {{ t("errorPage.home") }}
    </RetroButton>
  </GitkutNotice>
</template>
