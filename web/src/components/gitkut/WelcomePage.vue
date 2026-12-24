<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { useGitkutI18n } from "../../i18n";
import type {
  GitkutEditableProfile,
  GitkutMe,
  GitkutProfileDraft,
  GitkutRepo,
} from "../../types/gitkut";
import { getDisplayName } from "../../utils/gitkutDisplay";
import { firstDraft, isDraftValid } from "../../utils/profileEditor";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";
import FeaturedReposEditor from "./FeaturedReposEditor.vue";
import GitkutFooter from "./GitkutFooter.vue";
import GitkutTopbar from "./GitkutTopbar.vue";
import MoodField from "./MoodField.vue";
import ReadmeBadges from "./ReadmeBadges.vue";
import ShareLink from "./ShareLink.vue";
import SilkIcon from "./SilkIcon.vue";

// The first visit: make the page yours, then show it to someone.
const props = withDefaults(
  defineProps<{
    me: GitkutMe;
    profile: GitkutEditableProfile;
    repos: GitkutRepo[];
    step: "edit" | "share";
    /** The image apps show for this page. */
    cardUrl: string;
    apiUrl: string;
    /** Changes after a save, so the images are asked for again. */
    version: number;
    /** The username of whoever invited them, now a friend. */
    newFriend?: string;
    saving?: boolean;
    /** An already translated message about the last attempt to save. */
    error?: string;
    loading?: boolean;
  }>(),
  { newFriend: "", saving: false, error: "", loading: false },
);

const emit = defineEmits<{
  save: [draft: GitkutProfileDraft];
  skip: [];
  logout: [];
}>();

const { t } = useGitkutI18n();

const draft = reactive<GitkutProfileDraft>(firstDraft(props.profile));
const cardFailed = ref(false);
const name = computed(() => getDisplayName(props.me));
const pagePath = computed(() => `/${props.profile.slug}`);
const canSave = computed(() => isDraftValid(draft) && !props.saving);

function save() {
  if (canSave.value) {
    emit("save", {
      ...draft,
      featuredRepoIds: [...draft.featuredRepoIds],
      links: [...draft.links],
    });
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

    <main class="mx-auto w-full max-w-2xl px-4 py-8 md:px-6">
      <p
        v-if="newFriend"
        class="mb-4 flex items-center gap-2 rounded-lg border border-gitkut-yellowLine bg-gitkut-yellow p-3 text-sm font-bold text-[#554245]"
        role="status"
      >
        <SilkIcon name="group" />
        {{ t("welcome.newFriend", { username: newFriend }) }}
      </p>

      <form v-if="step === 'edit'" class="space-y-4" @submit.prevent="save">
        <div>
          <h1 class="break-words text-2xl font-bold">
            {{ t("welcome.title", { name }) }}
          </h1>
          <p class="mt-1 text-sm text-gitkut-muted">{{ t("welcome.intro") }}</p>
        </div>

        <RetroCard :title="t('welcome.mood')">
          <template #icon><SilkIcon name="smile" /></template>
          <MoodField v-model="draft.mood" :disabled="saving" />
        </RetroCard>

        <FeaturedReposEditor
          v-model="draft.featuredRepoIds"
          :repos="repos"
          :unavailable="repos.length === 0 && profile.publicRepos > 0"
          :chosen-names="profile.featuredRepos"
          :disabled="saving"
        />

        <p v-if="error" class="text-sm font-bold text-gitkut-primaryDark" role="alert">
          {{ error }}
        </p>

        <div class="flex flex-wrap items-center justify-between gap-3">
          <button
            class="gitkut-focus rounded text-sm text-gitkut-muted underline hover:text-gitkut-primary"
            type="button"
            :disabled="saving"
            @click="$emit('skip')"
          >
            {{ t("welcome.skip") }}
          </button>
          <RetroButton type="submit" :disabled="!canSave">
            {{ saving ? t("editProfile.saving") : t("welcome.save") }}
          </RetroButton>
        </div>
        <p class="text-right text-xs text-gitkut-muted">{{ t("welcome.later") }}</p>
      </form>

      <div v-else class="space-y-4">
        <div role="status">
          <h1 class="text-2xl font-bold">{{ t("welcome.ready") }}</h1>
          <p class="mt-1 text-sm text-gitkut-muted">{{ t("welcome.ready.hint") }}</p>
        </div>

        <RetroCard>
          <img
            v-if="!cardFailed"
            class="aspect-[1200/630] w-full rounded-lg border border-gitkut-line bg-gitkut-cardSoft"
            :src="cardUrl"
            :alt="t('share.imageAlt', { name })"
            width="1200"
            height="630"
            @error="cardFailed = true"
          />
          <p class="my-4 break-all text-center font-bold text-gitkut-primary">
            gitkut.com{{ pagePath }}
          </p>
          <ShareLink :path="pagePath" mine prominent />
        </RetroCard>

        <ReadmeBadges :api-url="apiUrl" :slug="profile.slug" :version="version" />

        <div class="flex flex-wrap justify-between gap-3 text-sm font-bold">
          <a class="text-gitkut-primary hover:underline" :href="pagePath">
            {{ t("welcome.openPage") }}
          </a>
          <a class="text-gitkut-primary hover:underline" href="/friends">
            {{ t("welcome.findFriends") }}
          </a>
        </div>
      </div>
    </main>
    <GitkutFooter />
  </div>
</template>
