<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import { PRIVACY_PATH } from "../../utils/privacy";

// Goes next to a button that starts the GitHub sign-in.
const { t } = useGitkutI18n();
</script>

<template>
  <p class="text-sm leading-6 text-gitkut-muted">
    {{ t("privacy.hint") }}
    <a class="font-bold text-gitkut-primary hover:underline" :href="PRIVACY_PATH">{{
      t("privacy.hint.link")
    }}</a>
  </p>
</template>
