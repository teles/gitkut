<script setup lang="ts">
import { CalendarDays, Link as LinkIcon } from "lucide-vue-next";
import { computed } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutUser } from "../../types/gitkut";
import {
  formatCompactNumber,
  getDisplayName,
  getYearFromDate,
} from "../../utils/gitkutDisplay";
import RetroAvatar from "../retro/RetroAvatar.vue";
import RetroCard from "../retro/RetroCard.vue";
import CopyLinkButton from "./CopyLinkButton.vue";

const props = withDefaults(
  defineProps<{
    user: GitkutUser;
    mood?: string;
    currentlyHackingOn?: string;
    profileViews?: number;
    profilePath?: string;
  }>(),
  {
    mood: "Hacking",
    currentlyHackingOn: "gitkut",
    profileViews: 1337,
    profilePath: "",
  },
);

const { t, locale } = useGitkutI18n();

const githubSince = computed(() => {
  const year = getYearFromDate(props.user.githubCreatedAt);

  return year ? t("profile.githubSince", { year }) : t("profile.githubSinceUnknown");
});
const path = computed(() => props.profilePath || `/${props.user.username}`);
</script>

<template>
  <RetroCard>
    <div class="flex flex-col items-center text-center">
      <RetroAvatar
        :src="user.avatarUrl"
        :alt="t('profile.avatarAlt', { name: getDisplayName(user) })"
        :name="getDisplayName(user)"
        size="lg"
      />

      <h1 class="mt-5 text-2xl font-bold leading-7 text-gitkut-ink">
        {{ getDisplayName(user) }}
      </h1>
      <a
        :href="user.url"
        target="_blank"
        rel="noreferrer"
        class="mt-1 text-sm font-medium text-gitkut-muted hover:text-gitkut-primary hover:underline"
      >
        @{{ user.username }}
      </a>

      <p
        class="mt-3 rounded-full border border-gitkut-pink bg-gitkut-pinkSoft px-3 py-1 text-xs font-medium text-gitkut-primaryDark"
      >
        {{ t("profile.hackingOn", { project: currentlyHackingOn }) }}
      </p>

      <div
        class="relative mt-4 w-full rounded-lg border border-gitkut-yellowLine bg-gitkut-yellow p-3 text-sm text-[#554245] shadow-inset"
      >
        <span
          class="absolute -left-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-gitkut-primary font-mono text-xs font-bold text-white"
        >
          "
        </span>
        {{ user.bio || t("profile.noBio") }}
      </div>
    </div>

    <div class="mt-5 space-y-2 text-sm text-gitkut-muted">
      <p class="flex items-center gap-2">
        <CalendarDays class="h-4 w-4" />
        {{ githubSince }}
      </p>
      <p class="flex items-center gap-2">
        <LinkIcon class="h-4 w-4" />
        <a :href="path" class="hover:text-gitkut-primary hover:underline">
          gitkut.com{{ path }}
        </a>
      </p>
    </div>

    <div class="mt-5 space-y-2">
      <div
        class="flex items-center justify-between rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-3 shadow-inset"
      >
        <span class="font-mono text-xs font-bold text-gitkut-muted">
          {{ t("profile.mood") }}
        </span>
        <strong class="text-sm text-gitkut-ink">{{ mood }}</strong>
      </div>
      <div
        class="flex items-center justify-between rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-3 shadow-inset"
      >
        <span class="font-mono text-xs font-bold text-gitkut-muted">
          {{ t("profile.views") }}
        </span>
        <strong class="text-xl text-gitkut-primary">
          {{ formatCompactNumber(profileViews, locale) }}
        </strong>
      </div>
    </div>

    <div class="mt-6 space-y-3">
      <!-- What the visitor can do with this person: the friendship button. -->
      <slot name="actions" />
      <CopyLinkButton :path="path" block />
    </div>
  </RetroCard>
</template>
