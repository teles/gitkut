<script setup lang="ts">
import { MailPlus } from "lucide-vue-next";
import { ref, useId } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutInvite } from "../../types/gitkut";
import { formatGitkutDate } from "../../utils/gitkutDisplay";
import { invitePath, readGitHubUsername } from "../../utils/invites";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";
import FriendRow from "./FriendRow.vue";
import ShareLink from "./ShareLink.vue";

export type InviteAction = (
  username: string,
) => Promise<{ username?: string; alreadyHere?: string; error?: string }>;
export type CancelInviteAction = (username: string) => Promise<{ error?: string }>;

const props = defineProps<{
  /** The address of the person who invites. */
  slug: string;
  /** Null when they could not be loaded. */
  invites: GitkutInvite[] | null;
  invite: InviteAction;
  cancel: CancelInviteAction;
  /** How many people they follow on GitHub are not here, when known. */
  followingNotHere?: number;
}>();

const { t, locale } = useGitkutI18n();
const fieldId = useId();
const text = ref("");
const busy = ref(false);
const cancelling = ref("");
const error = ref("");
const invited = ref("");
const alreadyHere = ref("");

async function submit() {
  const username = readGitHubUsername(text.value);

  invited.value = "";
  alreadyHere.value = "";
  error.value = username ? "" : t("invite.error.username");

  if (!username || busy.value) {
    return;
  }

  busy.value = true;
  const result = await props.invite(username);
  busy.value = false;

  error.value = result.error ?? "";
  alreadyHere.value = result.alreadyHere ?? "";
  invited.value = result.username ?? "";

  if (!result.error) {
    text.value = "";
  }
}

async function undo(username: string) {
  cancelling.value = username;
  const result = await props.cancel(username);
  cancelling.value = "";
  error.value = result.error ?? "";

  if (!result.error && invited.value === username) {
    invited.value = "";
  }
}
</script>

<template>
  <RetroCard :title="t('invite.title')">
    <template #icon>
      <MailPlus class="h-5 w-5 text-gitkut-primary" />
    </template>

    <p class="text-sm leading-5 text-gitkut-muted">{{ t("invite.body") }}</p>
    <p v-if="followingNotHere" class="mt-1 text-sm leading-5 text-gitkut-muted">
      {{ t("friendsPage.invite.body", { count: followingNotHere }) }}
    </p>

    <form class="mt-3" @submit.prevent="submit">
      <label class="text-sm font-bold" :for="fieldId">{{ t("invite.label") }}</label>
      <div class="mt-1 flex flex-wrap gap-2">
        <input
          :id="fieldId"
          v-model="text"
          class="gitkut-focus min-w-0 flex-1 basis-48 rounded-lg border border-gitkut-line bg-white px-3 py-2 text-sm shadow-inset"
          type="text"
          placeholder="@octocat"
          autocapitalize="none"
          autocomplete="off"
          spellcheck="false"
          :disabled="busy"
        />
        <RetroButton type="submit" :disabled="busy || !text.trim()">
          {{ busy ? t("invite.sending") : t("invite.submit") }}
        </RetroButton>
      </div>
    </form>

    <p v-if="error" class="mt-2 text-sm text-gitkut-primaryDark" role="alert">
      {{ error }}
    </p>
    <p v-if="alreadyHere" class="mt-2 text-sm" role="status">
      {{ t("invite.alreadyHere") }}
      <a
        class="font-bold text-gitkut-primary hover:underline"
        :href="`/${alreadyHere}`"
        >{{ t("invite.alreadyHere.open") }}</a
      >
    </p>

    <div
      v-if="invited"
      class="mt-3 rounded-lg border border-gitkut-yellowLine bg-gitkut-yellow p-4 text-sm text-[#554245]"
      role="status"
    >
      <p class="font-bold">{{ t("invite.ready", { username: invited }) }}</p>
      <p class="mt-1">{{ t("invite.ready.hint") }}</p>
      <p class="my-3 break-all font-bold text-gitkut-primary">
        gitkut.com{{ invitePath(slug) }}
      </p>
      <ShareLink :path="invitePath(slug)" :message="t('invite.message')" prominent />
    </div>

    <template v-if="invites?.length">
      <h3 class="mt-5 text-sm font-bold">{{ t("invite.open") }}</h3>
      <ul class="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
        <li v-for="person in invites" :key="person.username">
          <FriendRow
            :friend="{ ...person, slug: null }"
            not-here
            :note="
              t('invite.since', { date: formatGitkutDate(person.createdAt, locale) })
            "
          >
            <RetroButton
              variant="ghost"
              size="sm"
              :disabled="cancelling === person.username"
              @click="undo(person.username)"
            >
              {{ t("invite.cancel") }}
            </RetroButton>
          </FriendRow>
        </li>
      </ul>
      <div v-if="!invited" class="mt-3 max-w-xs">
        <ShareLink :path="invitePath(slug)" :message="t('invite.message')" />
      </div>
    </template>
  </RetroCard>
</template>
