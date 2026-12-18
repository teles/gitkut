<script setup lang="ts">
import { UserRound } from "lucide-vue-next";
import { useGitkutI18n } from "../../i18n";
import type { GitkutUser } from "../../types/gitkut";
import { getDisplayName } from "../../utils/gitkutDisplay";
import RetroCard from "../retro/RetroCard.vue";

defineProps<{
  user: GitkutUser;
}>();

const { t } = useGitkutI18n();
</script>

<template>
  <RetroCard :title="t('about.title')">
    <template #icon>
      <UserRound class="h-5 w-5 text-gitkut-primary" />
    </template>

    <div class="space-y-3 text-[15px] leading-6 text-gitkut-ink">
      <p>{{ t("about.intro", { name: getDisplayName(user) }) }}</p>
      <p>{{ user.bio || t("about.noBio") }}</p>
    </div>
  </RetroCard>
</template>
