<script setup lang="ts">
import LandingPage from "../components/gitkut/LandingPage.vue";

const route = useRoute();
const { me, ready, signingOut, signIn, signOut } = useGitkutSession();

await ready;

// The API sends people back here when the GitHub sign-in fails.
const loginFailed = computed(() => route.query.login === "error");
</script>

<template>
  <LandingPage
    :me="me"
    :loading="signingOut"
    :login-failed="loginFailed"
    @login="signIn"
    @logout="signOut"
  />
</template>
