<script setup lang="ts">
import { Users } from "lucide-vue-next";
import { computed } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutFriend, GitkutFriendPage } from "../../types/gitkut";
import { listNames } from "../../utils/friends";
import RetroCard from "../retro/RetroCard.vue";
import FriendAvatarLink from "./FriendAvatarLink.vue";

const props = withDefaults(
  defineProps<{
    /** The first friends, A to Z, or null while they could not be loaded. */
    friends: GitkutFriendPage | null;
    failed?: boolean;
    /** Where "View all" goes. */
    allPath: string;
    /** Friends the viewer shares with the owner of the page. */
    inCommon?: { total: number; friends: GitkutFriend[] } | null;
  }>(),
  {
    failed: false,
    inCommon: null,
  },
);

const { t } = useGitkutI18n();

const total = computed(() => props.friends?.total ?? 0);
const shown = computed(() => props.friends?.friends.slice(0, 9) ?? []);
const inCommonText = computed(() => {
  if (!props.inCommon || props.inCommon.total === 0) {
    return "";
  }

  const names = listNames(
    props.inCommon.friends.map((friend) => friend.name),
    props.inCommon.total,
    { and: t("friends.and"), more: (count) => t("friends.more", { count }) },
  );

  return t("friends.inCommon", { count: props.inCommon.total, names });
});
</script>

<template>
  <RetroCard :title="t('friends.title', { count: total })">
    <template #icon>
      <Users class="h-5 w-5 text-gitkut-primary" />
    </template>
    <template v-if="total > 0" #actions>
      <a class="text-xs font-bold text-gitkut-primary hover:underline" :href="allPath">
        {{ t("friends.viewAll") }}
      </a>
    </template>

    <p
      v-if="failed || !friends"
      class="rounded-lg border border-dashed border-gitkut-line p-4 text-sm text-gitkut-muted"
      role="alert"
    >
      {{ t("friends.loadError") }}
    </p>

    <ul v-else-if="shown.length" class="grid grid-cols-3 gap-3">
      <li v-for="friend in shown" :key="friend.username" class="min-w-0">
        <FriendAvatarLink :friend="friend" />
      </li>
    </ul>

    <p
      v-else
      class="rounded-lg border border-dashed border-gitkut-line p-4 text-sm text-gitkut-muted"
    >
      {{ t("friends.empty") }}
    </p>

    <p
      v-if="inCommonText"
      class="mt-3 border-t border-gitkut-lineSoft pt-3 text-xs leading-5 text-gitkut-muted"
    >
      {{ inCommonText }}
    </p>
  </RetroCard>
</template>
