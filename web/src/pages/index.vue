<script setup lang="ts">
import { FileText, Home, LogIn, Users, UserSquare } from "lucide-vue-next";
import GitkutTopbar from "../components/gitkut/GitkutTopbar.vue";
import RetroButton from "../components/retro/RetroButton.vue";
import { useGitkutI18n } from "../i18n";

const { t } = useGitkutI18n();
const route = useRoute();

const session = useGitkutSession();
const { me, signingOut, signIn, signOut } = session;

await session.ready;

// The API sends people back here when the GitHub sign-in fails.
const loginFailed = computed(() => route.query.login === "error");

function goHome() {
  window.location.href = "/dashboard";
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar :me="me" :loading="signingOut" @login="signIn" @logout="signOut" />

    <main class="mx-auto flex w-full max-w-gitkut flex-grow flex-col gap-10 px-6 py-12">
      <section
        class="flex flex-col items-center gap-10 rounded-lg border border-gitkut-lineSoft bg-white p-10 shadow-retro md:flex-row"
      >
        <div class="flex flex-1 flex-col items-start gap-4">
          <h1
            class="text-4xl font-bold italic leading-tight tracking-tight text-gitkut-ink"
          >
            {{ t("landing.title") }}
          </h1>
          <p class="max-w-lg text-base leading-7 text-gitkut-muted">
            {{ t("landing.lead") }}
          </p>
          <p
            v-if="loginFailed && !me"
            class="rounded-lg border border-gitkut-pink bg-gitkut-pinkSoft px-3 py-2 text-sm text-gitkut-primaryDark"
            role="alert"
          >
            {{ t("landing.loginError") }}
          </p>
          <RetroButton v-if="me" class="mt-2" @click="goHome">
            <Home class="h-4 w-4" />
            {{ t("nav.home") }}
          </RetroButton>
          <RetroButton v-else class="mt-2" @click="signIn">
            <LogIn class="h-4 w-4" />
            {{ t("nav.signInWithGitHub") }}
          </RetroButton>
        </div>
        <div class="w-full max-w-sm flex-1">
          <img
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAuYCLIbF7rtOBsxE-Xd20_Kg-20PSca971KpuiojcOOiqZcKA0Ao-bdE3HH0m8NQk7r4G9PO8XPV5u7wcWvNl3ApZjT9WjyqcDTKW8LI1UQw8VabH8xanZ00UnIe1z2Cp--8LSl7yMU9jqzI-mQ4gkaXyauUjnqDBxWqBY2Qx2-xx5hdXIQE7F64rObaNm1qWDTjoElWUaZmTTV-cP0Dk7r77JRXLTz258lZiNRFuPUmbqufLtnUlSvEhHIkunQ5d9CKOnBebjNKqV"
            :alt="t('landing.heroAlt')"
            class="h-auto w-full rounded-lg border border-gitkut-lineSoft object-cover"
          />
        </div>
      </section>

      <section class="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div
          class="flex flex-col gap-3 rounded-lg border border-gitkut-lineSoft bg-white p-6 shadow-retro"
        >
          <div
            class="flex h-10 w-10 items-center justify-center rounded-full bg-gitkut-bluePill"
          >
            <UserSquare class="h-5 w-5 text-gitkut-muted" />
          </div>
          <h2 class="text-base font-bold text-gitkut-ink">
            {{ t("landing.profiles.title") }}
          </h2>
          <p class="text-sm leading-6 text-gitkut-muted">
            {{ t("landing.profiles.body") }}
          </p>
        </div>
        <div
          class="flex flex-col gap-3 rounded-lg border border-gitkut-lineSoft bg-white p-6 shadow-retro"
        >
          <div
            class="flex h-10 w-10 items-center justify-center rounded-full bg-gitkut-bluePill"
          >
            <FileText class="h-5 w-5 text-gitkut-muted" />
          </div>
          <h2 class="text-base font-bold text-gitkut-ink">
            {{ t("landing.scrapbook.title") }}
          </h2>
          <p class="text-sm leading-6 text-gitkut-muted">
            {{ t("landing.scrapbook.body") }}
          </p>
        </div>
        <div
          class="flex flex-col gap-3 rounded-lg border border-gitkut-lineSoft bg-white p-6 shadow-retro"
        >
          <div
            class="flex h-10 w-10 items-center justify-center rounded-full bg-gitkut-bluePill"
          >
            <Users class="h-5 w-5 text-gitkut-muted" />
          </div>
          <h2 class="text-base font-bold text-gitkut-ink">
            {{ t("landing.communities.title") }}
          </h2>
          <p class="text-sm leading-6 text-gitkut-muted">
            {{ t("landing.communities.body") }}
          </p>
        </div>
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
