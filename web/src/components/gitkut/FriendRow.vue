<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import type { GitkutFriend } from "../../types/gitkut";
import { scrapbookPath } from "../../utils/scraps";
import RetroAvatar from "../retro/RetroAvatar.vue";

withDefaults(
  defineProps<{
    friend: GitkutFriend;
    /** A line under the name: why they are suggested, when they asked... */
    note?: string;
    /** Offer the link to their scrapbook. */
    scrapLink?: boolean;
    /** They have no page because they are not on Gitkut. */
    notHere?: boolean;
  }>(),
  { note: "", scrapLink: false, notHere: false },
);

const { t } = useGitkutI18n();
</script>

<template>
  <div
    class="flex flex-wrap items-center gap-3 rounded-lg border border-gitkut-lineSoft bg-white p-3"
  >
    <RetroAvatar
      :src="friend.avatarUrl"
      :alt="t('profile.avatarAlt', { name: friend.name })"
      :name="friend.name"
      size="sm"
    />

    <div class="min-w-0 flex-1">
      <a
        v-if="friend.slug"
        class="block truncate text-sm font-bold text-gitkut-primary hover:underline"
        :href="`/${friend.slug}`"
      >
        {{ friend.name }}
      </a>
      <span v-else class="block truncate text-sm font-bold text-gitkut-ink">
        {{ friend.name }}
      </span>
      <span class="block truncate text-xs text-gitkut-muted">
        @{{ friend.username }}
        <template v-if="!friend.slug && !notHere">
          · {{ t("friends.privateProfile") }}</template
        >
      </span>
      <span v-if="note" class="mt-0.5 block text-xs text-gitkut-muted">{{ note }}</span>
      <a
        v-if="scrapLink && friend.slug"
        class="mt-0.5 inline-block text-xs font-bold text-gitkut-primary hover:underline"
        :href="scrapbookPath(friend.slug)"
      >
        {{ t("friends.scrap") }}
      </a>
    </div>

    <div v-if="$slots.default" class="flex shrink-0 flex-wrap items-center gap-2">
      <slot />
    </div>
  </div>
</template>
