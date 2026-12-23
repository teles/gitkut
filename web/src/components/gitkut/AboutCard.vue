<script setup lang="ts">
import { UserRound } from "lucide-vue-next";
import { useGitkutI18n } from "../../i18n";
import type { GitkutUser } from "../../types/gitkut";
import RetroCard from "../retro/RetroCard.vue";
import CardEditLink from "./CardEditLink.vue";

defineProps<{
  user: GitkutUser;
  /** Where the owner edits this; absent for everyone else. */
  editPath?: string;
}>();

const { t } = useGitkutI18n();
</script>

<template>
  <RetroCard :title="t('about.title')">
    <template #icon>
      <UserRound class="h-5 w-5 text-gitkut-primary" />
    </template>
    <template v-if="editPath" #actions>
      <CardEditLink :href="editPath">{{ t("about.edit") }}</CardEditLink>
    </template>

    <p class="whitespace-pre-line break-words text-[15px] leading-6 text-gitkut-ink">
      {{ user.bio || t("about.noBio") }}
    </p>
  </RetroCard>
</template>
