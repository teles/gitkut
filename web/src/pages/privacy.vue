<script setup lang="ts">
import PrivacyPage from "../components/gitkut/PrivacyPage.vue";
import { useGitkutI18n } from "../i18n";

const { t } = useGitkutI18n();
const { me, ready, signingOut, signIn, signOut } = useGitkutSession();

await ready;

useHead(() => ({ title: `${t("privacy.title")} | Gitkut` }));
</script>

<template>
  <PrivacyPage :me="me" :loading="signingOut" @login="signIn" @logout="signOut" />
</template>
