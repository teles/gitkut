<script setup lang="ts">
import { LogIn } from "lucide-vue-next";
import { computed } from "vue";
import { useGitkutI18n } from "../../i18n";
import type {
  FriendshipControl,
  FriendshipFailure,
  GitkutMe,
  GitkutProfile,
  GitkutUser,
} from "../../types/gitkut";
import { getDisplayName } from "../../utils/gitkutDisplay";
import { myFriendsPath } from "../../utils/friends";
import RetroAvatar from "../retro/RetroAvatar.vue";
import RetroButton from "../retro/RetroButton.vue";
import FriendshipButton from "./FriendshipButton.vue";
import GitkutFooter from "./GitkutFooter.vue";
import GitkutTopbar from "./GitkutTopbar.vue";
import PrivacyHint from "./PrivacyHint.vue";

// Where the link of an invite leads.
const props = withDefaults(
  defineProps<{
    /** Who invites. */
    user: GitkutUser;
    profile: GitkutProfile;
    me?: GitkutMe | null;
    friendship?: FriendshipControl | null;
    /** That friendship could not be looked up. */
    friendshipFailure?: FriendshipFailure | null;
    loading?: boolean;
  }>(),
  { me: null, friendship: null, friendshipFailure: null, loading: false },
);

defineEmits<{ accept: []; login: []; logout: [] }>();

const { t } = useGitkutI18n();
const name = computed(() => props.profile.displayName || getDisplayName(props.user));
const isOwner = computed(
  () => props.me?.username.toLowerCase() === props.user.username.toLowerCase(),
);
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar
      :me="me"
      :loading="loading"
      @login="$emit('login')"
      @logout="$emit('logout')"
    />

    <main class="mx-auto flex w-full max-w-xl flex-grow items-center px-4 py-10">
      <section class="gitkut-card-frame w-full p-6 text-center sm:p-8">
        <div class="flex justify-center">
          <RetroAvatar
            :src="user.avatarUrl"
            :alt="t('profile.avatarAlt', { name })"
            :name="name"
            size="lg"
          />
        </div>
        <h1 class="mt-5 break-words text-2xl font-bold">
          {{ isOwner ? t("invitePage.own") : t("invitePage.title", { name }) }}
        </h1>
        <p class="mt-1 text-sm font-bold text-gitkut-primary">{{ t("slogan") }}</p>
        <p class="mt-4 text-sm leading-6 text-gitkut-muted">
          {{ isOwner ? t("invitePage.own.body") : t("landing.lead") }}
        </p>

        <div class="mx-auto mt-6 max-w-xs">
          <RetroButton v-if="isOwner" :href="myFriendsPath()" block>
            {{ t("invitePage.own.back") }}
          </RetroButton>
          <FriendshipButton
            v-else-if="me"
            :control="friendship"
            :failure="friendshipFailure"
            signed-in
            :name="name"
          />
          <RetroButton v-else block :disabled="loading" @click="$emit('accept')">
            <LogIn class="h-4 w-4" />
            {{ t("invitePage.accept") }}
          </RetroButton>
        </div>
        <p v-if="!me" class="mt-3 text-xs leading-5 text-gitkut-muted">
          {{ t("invitePage.hint", { name }) }}
        </p>
        <PrivacyHint v-if="!me" class="mt-3" />

        <a
          v-if="!isOwner"
          class="mt-5 inline-block text-sm font-bold text-gitkut-primary hover:underline"
          :href="`/${profile.slug}`"
        >
          {{ t("invitePage.see", { name }) }}
        </a>
      </section>
    </main>
    <GitkutFooter />
  </div>
</template>
