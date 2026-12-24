<script setup lang="ts">
import { CalendarDays, Link as LinkIcon, MapPin } from "lucide-vue-next";
import { computed } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutCompliments, GitkutUser } from "../../types/gitkut";
import { NO_COMPLIMENTS } from "../../utils/compliments";
import { getDisplayName, getYearFromDate } from "../../utils/gitkutDisplay";
import { EDIT_PROFILE_PATH } from "../../utils/profileEditor";
import RetroCard from "../retro/RetroCard.vue";
import ComplimentsRow from "./ComplimentsRow.vue";
import ShareLink from "./ShareLink.vue";
import ProfileLinks from "./ProfileLinks.vue";
import ProfileSummary from "./ProfileSummary.vue";

const props = withDefaults(
  defineProps<{
    user: GitkutUser;
    mood?: string;
    currentlyHackingOn?: string;
    links?: string[];
    /** What friends say about this person. */
    compliments?: GitkutCompliments;
    profilePath?: string;
    /** The reader is looking at their own page. */
    mine?: boolean;
  }>(),
  {
    mood: "",
    currentlyHackingOn: "",
    links: () => [],
    compliments: () => NO_COMPLIMENTS,
    profilePath: "",
    mine: false,
  },
);

const { t } = useGitkutI18n();

const githubSince = computed(() => {
  const year = getYearFromDate(props.user.githubCreatedAt);

  return year ? t("profile.githubSince", { year }) : t("profile.githubSinceUnknown");
});
const path = computed(() => props.profilePath || `/${props.user.username}`);
</script>

<template>
  <RetroCard>
    <ProfileSummary
      :name="getDisplayName(user)"
      :username="user.username"
      :avatar-url="user.avatarUrl"
      :mood="mood"
      :currently-hacking-on="currentlyHackingOn"
    />

    <ComplimentsRow class="mt-4" :compliments="compliments" />

    <div class="mt-4 space-y-2 text-sm text-gitkut-muted">
      <p v-if="user.location" class="flex items-center gap-2">
        <MapPin class="h-4 w-4 shrink-0" />
        <span class="min-w-0 break-words">{{ user.location }}</span>
      </p>
      <p class="flex items-center gap-2">
        <CalendarDays class="h-4 w-4 shrink-0" />
        {{ githubSince }}
      </p>
      <p class="flex items-center gap-2">
        <LinkIcon class="h-4 w-4 shrink-0" />
        <a
          :href="path"
          class="min-w-0 break-all hover:text-gitkut-primary hover:underline"
        >
          gitkut.com{{ path }}
        </a>
      </p>
    </div>
    <ProfileLinks class="mt-2" :links="links" />

    <div class="mt-6 space-y-3">
      <!-- What the reader can do here: edit their page, or be friends. -->
      <slot name="actions" />
      <ShareLink :path="path" :mine="mine" />
      <a
        v-if="mine"
        class="block text-center text-xs font-bold text-gitkut-primary hover:underline"
        :href="`${EDIT_PROFILE_PATH}#readme`"
      >
        {{ t("readme.link") }}
      </a>
      <slot name="after" />
    </div>
  </RetroCard>
</template>
