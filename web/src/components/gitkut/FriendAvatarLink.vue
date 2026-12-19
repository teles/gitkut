<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import type { GitkutFriend } from "../../types/gitkut";
import RetroAvatar from "../retro/RetroAvatar.vue";

defineProps<{ friend: GitkutFriend }>();

const { t } = useGitkutI18n();
</script>

<template>
  <component
    :is="friend.slug ? 'a' : 'span'"
    :href="friend.slug ? `/${friend.slug}` : undefined"
    class="group flex min-w-0 flex-col items-center gap-1 text-center"
    :title="friend.slug ? `@${friend.username}` : t('friends.privateProfile')"
  >
    <RetroAvatar
      :src="friend.avatarUrl"
      :alt="t('profile.avatarAlt', { name: friend.name })"
      :name="friend.name"
      size="sm"
    />
    <span
      class="w-full truncate text-xs font-bold text-gitkut-primary"
      :class="{
        'group-hover:underline': friend.slug,
        'text-gitkut-muted': !friend.slug,
      }"
    >
      {{ friend.name }}
    </span>
  </component>
</template>
