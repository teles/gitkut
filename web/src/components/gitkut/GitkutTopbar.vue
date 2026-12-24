<script setup lang="ts">
import { LogIn, LogOut, RotateCcw } from "lucide-vue-next";
import { computed, inject, ref } from "vue";
import { LOCALES, useGitkutI18n, type Locale } from "../../i18n";
import type { GitkutMe, TopbarSection } from "../../types/gitkut";
import { scrapbookPath } from "../../utils/scraps";
import { SIGN_OUT_FAILED } from "../../utils/session";
import RetroButton from "../retro/RetroButton.vue";

const props = withDefaults(
  defineProps<{
    /** The signed-in person, or null when nobody is signed in. */
    me?: GitkutMe | null;
    loading?: boolean;
    /** The section being shown, when it is one of the signed-in person's own. */
    current?: TopbarSection | null;
    /** Offer the button that reads GitHub again. */
    refreshable?: boolean;
  }>(),
  {
    me: null,
    loading: false,
    current: null,
    refreshable: false,
  },
);

defineEmits<{
  login: [];
  logout: [];
  refresh: [];
}>();

const { t, locale, setLocale } = useGitkutI18n();
// Set by the page's session when ending it failed: the person is still in.
const signOutFailed = inject(SIGN_OUT_FAILED, ref(false));

const authenticated = computed(() => Boolean(props.me));
const slug = computed(() => props.me?.slug ?? "");
const newScraps = computed(() => props.me?.newScraps ?? 0);
const friendRequests = computed(() => props.me?.friendRequests ?? 0);

const LOCALE_LABELS: Record<Locale, { short: string; name: string }> = {
  en: { short: "EN", name: "English" },
  "pt-BR": { short: "PT", name: "Português" },
};

const linkClass = "rounded px-2 py-1 hover:bg-white/40 hover:text-gitkut-primary";
const currentClass =
  "rounded px-2 py-1 text-gitkut-primary underline decoration-2 underline-offset-8";
</script>

<template>
  <header
    class="sticky top-0 z-40 border-b border-gitkut-line bg-gradient-to-b from-gitkut-topbar to-gitkut-topbarDeep"
  >
    <div
      class="mx-auto flex min-h-16 max-w-gitkut flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between md:px-6"
    >
      <div class="flex flex-wrap items-center gap-5">
        <a
          class="text-3xl font-bold italic text-gitkut-primary"
          :href="authenticated ? '/dashboard' : '/'"
        >
          Gitkut
        </a>

        <nav
          v-if="authenticated"
          class="flex flex-wrap items-center gap-1 text-sm font-bold text-gitkut-muted md:text-base"
          :aria-label="t('nav.sections')"
        >
          <a
            :class="current === 'home' ? currentClass : linkClass"
            :aria-current="current === 'home' ? 'page' : undefined"
            href="/dashboard"
          >
            {{ t("nav.home") }}
          </a>
          <a
            :class="current === 'profile' ? currentClass : linkClass"
            :aria-current="current === 'profile' ? 'page' : undefined"
            :href="`/${slug}`"
          >
            {{ t("nav.profile") }}
          </a>
          <a
            :class="current === 'scrapbook' ? currentClass : linkClass"
            :aria-current="current === 'scrapbook' ? 'page' : undefined"
            :href="scrapbookPath(slug)"
          >
            {{ t("nav.scrapbook") }}
            <span
              v-if="newScraps > 0"
              class="ml-1 inline-grid min-w-5 place-items-center rounded-full bg-gitkut-primary px-1.5 font-mono text-[11px] leading-5 text-white no-underline"
              :title="t('nav.newScraps', { count: newScraps })"
            >
              <span aria-hidden="true">{{ newScraps > 99 ? "99+" : newScraps }}</span>
              <span class="sr-only">{{
                t("nav.newScraps", { count: newScraps })
              }}</span>
            </span>
          </a>
          <a
            :class="current === 'friends' ? currentClass : linkClass"
            :aria-current="current === 'friends' ? 'page' : undefined"
            href="/friends"
          >
            {{ t("nav.friends") }}
            <span
              v-if="friendRequests > 0"
              class="ml-1 inline-grid min-w-5 place-items-center rounded-full bg-gitkut-primary px-1.5 font-mono text-[11px] leading-5 text-white no-underline"
              :title="t('nav.friendRequests', { count: friendRequests })"
            >
              <span aria-hidden="true">{{
                friendRequests > 99 ? "99+" : friendRequests
              }}</span>
              <span class="sr-only">{{
                t("nav.friendRequests", { count: friendRequests })
              }}</span>
            </span>
          </a>
        </nav>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div
          class="flex items-center gap-1 font-mono text-[11px] font-bold text-gitkut-muted"
          role="group"
          :aria-label="t('nav.language')"
        >
          <template v-for="(option, index) in LOCALES" :key="option">
            <span v-if="index > 0" aria-hidden="true">|</span>
            <button
              class="gitkut-focus rounded px-1 py-0.5"
              :class="
                option === locale
                  ? 'text-gitkut-primary underline decoration-2 underline-offset-4'
                  : 'hover:text-gitkut-primary'
              "
              type="button"
              :lang="option"
              :title="LOCALE_LABELS[option].name"
              :aria-label="LOCALE_LABELS[option].name"
              :aria-pressed="option === locale"
              @click="setLocale(option)"
            >
              {{ LOCALE_LABELS[option].short }}
            </button>
          </template>
        </div>

        <RetroButton
          v-if="authenticated && refreshable"
          variant="ghost"
          size="sm"
          :disabled="loading"
          @click="$emit('refresh')"
        >
          <RotateCcw class="h-4 w-4" :class="{ 'animate-spin': loading }" />
          {{ t("nav.refresh") }}
        </RetroButton>

        <RetroButton
          v-if="authenticated"
          variant="ghost"
          size="sm"
          :disabled="loading"
          @click="$emit('logout')"
        >
          <LogOut class="h-4 w-4" />
          {{ t("nav.signOut") }}
        </RetroButton>

        <RetroButton v-else size="sm" :disabled="loading" @click="$emit('login')">
          <LogIn class="h-4 w-4" />
          {{ t("nav.signIn") }}
        </RetroButton>

        <p
          v-if="authenticated && signOutFailed"
          class="w-full text-xs font-bold text-gitkut-primaryDark md:text-right"
          role="alert"
        >
          {{ t("nav.signOutError") }}
        </p>
      </div>
    </div>
  </header>
</template>
