<script setup lang="ts">
import { ExternalLink, Eye, MapPin, Smile, UserRound, Users } from "lucide-vue-next";
import { computed, reactive, watch } from "vue";
import { useGitkutI18n } from "../../i18n";
import type {
  GitkutEditableProfile,
  GitkutMe,
  GitkutProfileDraft,
  GitkutRepo,
} from "../../types/gitkut";
import { formatCompactNumber } from "../../utils/gitkutDisplay";
import {
  ACCOUNT_PATH,
  draftFromProfile,
  draftsDiffer,
  isDraftValid,
  PROFILE_LIMITS,
} from "../../utils/profileEditor";
import RetroAvatar from "../retro/RetroAvatar.vue";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";
import FeaturedReposEditor from "./FeaturedReposEditor.vue";
import GitkutTopbar from "./GitkutTopbar.vue";
import LinksEditor from "./LinksEditor.vue";
import MoodField from "./MoodField.vue";
import ProfileLinks from "./ProfileLinks.vue";
import ProfileSummary from "./ProfileSummary.vue";
import ReadmeBadges from "./ReadmeBadges.vue";
import ReadmeSetup from "./ReadmeSetup.vue";
import TextField from "./TextField.vue";
import GitkutFooter from "./GitkutFooter.vue";

const props = withDefaults(
  defineProps<{
    me: GitkutMe;
    profile: GitkutEditableProfile;
    repos: GitkutRepo[];
    /** Links on their GitHub profile, to offer. */
    suggestedLinks?: string[];
    apiUrl: string;
    /** They have a README on their page. */
    hasReadme?: boolean;
    savingReadme?: boolean;
    /** An already translated message about turning the README on or off. */
    readmeError?: string;
    /** Changes when the profile does, for the preview of the badges. */
    version: number;
    saving?: boolean;
    /** An already translated message about the last attempt to save. */
    error?: string;
    loading?: boolean;
  }>(),
  {
    suggestedLinks: () => [],
    hasReadme: false,
    savingReadme: false,
    readmeError: "",
    saving: false,
    error: "",
    loading: false,
  },
);

const emit = defineEmits<{
  save: [draft: GitkutProfileDraft];
  cancel: [];
  /** Whether leaving now would lose something. */
  dirty: [value: boolean];
  /** Saved at once, apart from the rest of the page. */
  setShowReadme: [value: boolean];
  logout: [];
}>();

const { t, locale } = useGitkutI18n();

const saved = draftFromProfile(props.profile);
const draft = reactive<GitkutProfileDraft>(draftFromProfile(props.profile));

const pagePath = computed(() => `/${props.profile.slug}`);
const githubName = computed(() => props.profile.githubName || props.profile.username);
const changed = computed(() => draftsDiffer(saved, draft));
const canSave = computed(() => changed.value && isDraftValid(draft) && !props.saving);
const reposUnavailable = computed(
  () => props.repos.length === 0 && props.profile.publicRepos > 0,
);

watch(changed, (value) => emit("dirty", value));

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

    <main class="mx-auto w-full max-w-gitkut px-4 py-5 md:px-6">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 class="text-2xl font-bold">{{ t("editProfile.title") }}</h1>
        <a
          class="text-sm font-bold text-gitkut-primary hover:underline"
          :href="pagePath"
        >
          {{ t("editProfile.back") }}
        </a>
      </div>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <form class="space-y-4 lg:col-span-8" @submit.prevent="save">
          <RetroCard :title="t('editProfile.about')">
            <template #icon>
              <UserRound class="h-5 w-5 text-gitkut-primary" />
            </template>
            <div class="space-y-4">
              <TextField
                v-model="draft.displayName"
                :label="t('editProfile.displayName')"
                :hint="t('editProfile.displayName.hint')"
                :placeholder="githubName"
                :max="PROFILE_LIMITS.displayName"
                :disabled="saving"
              />
              <TextField
                v-model="draft.bio"
                multiline
                :label="t('editProfile.bio')"
                :hint="t('editProfile.bio.hint')"
                :placeholder="profile.githubBio ?? ''"
                :max="PROFILE_LIMITS.bio"
                :disabled="saving"
              >
                <template v-if="profile.githubBio" #action>
                  <button
                    class="gitkut-focus rounded text-xs font-bold text-gitkut-primary hover:underline"
                    type="button"
                    :disabled="saving"
                    @click="draft.bio = profile.githubBio ?? ''"
                  >
                    {{ t("editProfile.bio.useGitHub") }}
                  </button>
                </template>
              </TextField>
            </div>
          </RetroCard>

          <RetroCard :title="t('editProfile.now')">
            <template #icon>
              <Smile class="h-5 w-5 text-gitkut-primary" />
            </template>
            <div class="space-y-4">
              <MoodField v-model="draft.mood" :disabled="saving" />
              <TextField
                v-model="draft.currentlyHackingOn"
                :label="t('editProfile.hackingOn')"
                :hint="t('editProfile.hackingOn.hint')"
                :max="PROFILE_LIMITS.currentlyHackingOn"
                :disabled="saving"
              />
            </div>
          </RetroCard>

          <LinksEditor
            v-model="draft.links"
            :suggestions="suggestedLinks"
            :disabled="saving"
          />

          <div id="repositories" class="scroll-mt-24">
            <FeaturedReposEditor
              v-model="draft.featuredRepoIds"
              :repos="repos"
              :unavailable="reposUnavailable"
              :chosen-names="profile.featuredRepos"
              :disabled="saving"
            />
          </div>

          <RetroCard :title="t('editProfile.github')">
            <div class="flex items-center gap-3">
              <RetroAvatar
                :src="profile.avatarUrl"
                :alt="t('profile.avatarAlt', { name: profile.username })"
                :name="profile.username"
                size="sm"
              />
              <div class="min-w-0 text-sm text-gitkut-muted">
                <p class="font-bold text-gitkut-ink">@{{ profile.username }}</p>
                <p class="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span v-if="profile.location" class="inline-flex items-center gap-1">
                    <MapPin class="h-4 w-4" />{{ profile.location }}
                  </span>
                  <span class="inline-flex items-center gap-1">
                    <Users class="h-4 w-4" />
                    {{
                      t("editProfile.github.followers", {
                        count: formatCompactNumber(profile.followers, locale),
                      })
                    }}
                  </span>
                </p>
              </div>
            </div>
            <p class="mt-3 text-sm text-gitkut-muted">
              {{ t("editProfile.github.body") }}
            </p>
            <a
              class="mt-2 inline-flex items-center gap-1 text-sm font-bold text-gitkut-primary hover:underline"
              href="https://github.com/settings/profile"
              target="_blank"
              rel="noreferrer"
            >
              {{ t("editProfile.github.open") }}
              <ExternalLink class="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </RetroCard>

          <p
            v-if="error"
            class="text-sm font-bold text-gitkut-primaryDark"
            role="alert"
          >
            {{ error }}
          </p>

          <div class="flex flex-wrap items-center gap-3">
            <RetroButton type="submit" :disabled="!canSave">
              {{ saving ? t("editProfile.saving") : t("editProfile.save") }}
            </RetroButton>
            <RetroButton variant="ghost" :disabled="saving" @click="$emit('cancel')">
              {{ t("editProfile.cancel") }}
            </RetroButton>
            <p
              v-if="changed && !saving"
              class="text-sm text-gitkut-muted"
              role="status"
            >
              {{ t("editProfile.unsaved") }}
            </p>
          </div>
        </form>

        <aside class="lg:col-span-4 lg:row-span-3">
          <div class="lg:sticky lg:top-24">
            <RetroCard
              :title="t('editProfile.preview')"
              :eyebrow="t('editProfile.preview.eyebrow')"
            >
              <template #icon>
                <Eye class="h-5 w-5 text-gitkut-primary" />
              </template>
              <ProfileSummary
                preview
                :name="draft.displayName.trim() || githubName"
                :username="profile.username"
                :avatar-url="profile.avatarUrl"
                :mood="draft.mood.trim()"
                :currently-hacking-on="draft.currentlyHackingOn.trim()"
              />
              <ProfileLinks class="mt-4" :links="draft.links" />
            </RetroCard>
          </div>
        </aside>

        <div id="gitkut-readme" class="scroll-mt-24 lg:col-span-8">
          <ReadmeSetup
            :username="profile.username"
            :exists="hasReadme"
            :shown="me.showReadme"
            :saving="savingReadme"
            :error="readmeError"
            @set-shown="$emit('setShowReadme', $event)"
          />
        </div>

        <div id="readme" class="scroll-mt-24 lg:col-span-8">
          <ReadmeBadges :api-url="apiUrl" :slug="profile.slug" :version="version" />
        </div>

        <p class="text-sm lg:col-span-8">
          <a class="font-bold text-gitkut-primary hover:underline" :href="ACCOUNT_PATH">
            {{ t("account.link") }}
          </a>
        </p>
      </div>
    </main>
    <GitkutFooter />
  </div>
</template>
