<script setup lang="ts">
import { Ban, Download, Flag, Trash2 } from "lucide-vue-next";
import { computed, ref, useId } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutBlockedPerson, GitkutMe } from "../../types/gitkut";
import { PRIVACY_PATH } from "../../utils/privacy";
import { EDIT_PROFILE_PATH, REPORTS_PATH } from "../../utils/profileEditor";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";
import FriendRow from "./FriendRow.vue";
import GitkutFooter from "./GitkutFooter.vue";
import GitkutTopbar from "./GitkutTopbar.vue";

const props = withDefaults(
  defineProps<{
    me: GitkutMe;
    /** Where the file with their data is downloaded from. */
    exportUrl: string;
    /** Null when the list could not be loaded. */
    blocked: GitkutBlockedPerson[] | null;
    /** The username being unblocked right now. */
    unblocking?: string;
    unblockFailed?: boolean;
    deleting?: boolean;
    deleteFailed?: boolean;
    loading?: boolean;
  }>(),
  {
    unblocking: "",
    unblockFailed: false,
    deleting: false,
    deleteFailed: false,
    loading: false,
  },
);

const emit = defineEmits<{
  unblock: [username: string];
  deleteAccount: [];
  logout: [];
}>();

const { t } = useGitkutI18n();
const confirmation = ref("");
const fieldId = useId();
const confirmed = computed(
  () => confirmation.value.trim().toLowerCase() === props.me.username.toLowerCase(),
);

function submit() {
  if (confirmed.value && !props.deleting) {
    emit("deleteAccount");
  }
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar
      :me="me"
      :loading="loading"
      current="profile"
      @logout="$emit('logout')"
    />

    <main class="mx-auto w-full max-w-3xl space-y-4 px-4 py-5 md:px-6">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h1 class="text-2xl font-bold">{{ t("account.title") }}</h1>
        <a
          class="text-sm font-bold text-gitkut-primary hover:underline"
          :href="EDIT_PROFILE_PATH"
        >
          {{ t("account.back") }}
        </a>
      </div>

      <RetroCard v-if="me.moderator" :title="t('reports.title')">
        <template #icon><Flag class="h-5 w-5 text-gitkut-primary" /></template>
        <RetroButton variant="secondary" :href="REPORTS_PATH">
          {{ t("account.reports") }}
        </RetroButton>
      </RetroCard>

      <RetroCard :title="t('account.blocked')">
        <template #icon><Ban class="h-5 w-5 text-gitkut-primary" /></template>
        <p class="text-sm text-gitkut-muted">{{ t("block.explain") }}</p>
        <p v-if="!blocked" class="mt-3 text-sm text-gitkut-primaryDark" role="alert">
          {{ t("account.blocked.error") }}
        </p>
        <ul v-else-if="blocked.length" class="mt-3 space-y-2">
          <li v-for="person in blocked" :key="person.username">
            <FriendRow :friend="{ ...person, slug: person.username }">
              <RetroButton
                variant="ghost"
                size="sm"
                :disabled="unblocking !== ''"
                @click="$emit('unblock', person.username)"
              >
                {{ t("block.undo") }}
              </RetroButton>
            </FriendRow>
          </li>
        </ul>
        <p v-else class="mt-3 text-sm font-bold">{{ t("account.blocked.none") }}</p>
        <p
          v-if="unblockFailed"
          class="mt-2 text-sm text-gitkut-primaryDark"
          role="alert"
        >
          {{ t("friendship.error.generic") }}
        </p>
      </RetroCard>

      <RetroCard :title="t('account.export')">
        <template #icon><Download class="h-5 w-5 text-gitkut-primary" /></template>
        <p class="text-sm leading-6">{{ t("account.export.what") }}</p>
        <div class="mt-3 flex flex-wrap items-center gap-4">
          <RetroButton variant="secondary" :href="exportUrl">
            <Download class="h-4 w-4" />
            {{ t("account.export.yes") }}
          </RetroButton>
          <a
            class="text-sm font-bold text-gitkut-primary hover:underline"
            :href="PRIVACY_PATH"
          >
            {{ t("privacy.hint.link") }}
          </a>
        </div>
      </RetroCard>

      <RetroCard :title="t('account.delete')">
        <template #icon><Trash2 class="h-5 w-5 text-gitkut-primary" /></template>
        <p class="text-sm">{{ t("account.delete.what") }}</p>
        <ul class="mt-2 list-disc space-y-1 pl-5 text-sm text-gitkut-muted">
          <li>{{ t("account.delete.page") }}</li>
          <li>{{ t("account.delete.scraps") }}</li>
          <li>{{ t("account.delete.github") }}</li>
        </ul>
        <form class="mt-4 space-y-3" @submit.prevent="submit">
          <label class="block text-sm font-bold" :for="fieldId">
            {{ t("account.delete.confirm", { username: me.username }) }}
          </label>
          <input
            :id="fieldId"
            v-model="confirmation"
            class="gitkut-focus w-full max-w-xs rounded-lg border border-gitkut-line bg-white px-3 py-2 text-sm"
            type="text"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            :disabled="deleting"
          />
          <div>
            <RetroButton type="submit" :disabled="!confirmed || deleting">
              {{ deleting ? t("account.delete.working") : t("account.delete.yes") }}
            </RetroButton>
          </div>
          <p v-if="deleteFailed" class="text-sm text-gitkut-primaryDark" role="alert">
            {{ t("account.delete.error") }}
          </p>
        </form>
      </RetroCard>
    </main>
    <GitkutFooter />
  </div>
</template>
