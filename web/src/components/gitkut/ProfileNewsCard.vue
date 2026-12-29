<script setup lang="ts">
import { ref } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutNewsItem, NewsItemActions } from "../../types/gitkut";
import RetroCard from "../retro/RetroCard.vue";
import NewsItem from "./NewsItem.vue";
import SilkIcon from "./SilkIcon.vue";

// What the owner of the page told their friends. The API sends it only to them
// and to their friends; for everyone else there is no card.
defineProps<{
  news: GitkutNewsItem | null;
  mine?: boolean;
  actions?: NewsItemActions;
}>();

const { t } = useGitkutI18n();
/** It was reported on this visit, and is gone. */
const reported = ref(false);
</script>

<template>
  <RetroCard v-if="news || reported" :title="t('news.profileTitle')">
    <template #icon><SilkIcon name="newspaper" /></template>
    <NewsItem
      v-if="news"
      :key="news.id"
      :item="news"
      :mine="mine"
      :actions="actions"
      @reported="reported = true"
    />
    <p v-else class="text-sm text-gitkut-muted" role="status">
      {{ t("news.reported") }}
    </p>
  </RetroCard>
</template>
