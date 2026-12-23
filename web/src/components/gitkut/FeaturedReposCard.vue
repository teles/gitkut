<script setup lang="ts">
import { FolderOpen } from "lucide-vue-next";
import { computed } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutRepo } from "../../types/gitkut";
import RetroCard from "../retro/RetroCard.vue";
import CardEditLink from "./CardEditLink.vue";
import RepoCard from "./RepoCard.vue";

const props = withDefaults(
  defineProps<{
    /** The most recently updated ones, shown when the owner chose none. */
    repos: GitkutRepo[];
    /** The owner's own choice, in their order. */
    featured?: GitkutRepo[];
    ownerName?: string;
    limit?: number;
    /** Where the owner edits this; absent for everyone else. */
    editPath?: string;
  }>(),
  {
    featured: () => [],
    ownerName: "",
    limit: 4,
    editPath: undefined,
  },
);

const { t } = useGitkutI18n();
const visibleRepos = computed(() =>
  props.featured.length ? props.featured : props.repos.slice(0, props.limit),
);
const eyebrow = computed(() => {
  if (props.featured.length) {
    return t("repos.pickedBy", { name: props.ownerName });
  }

  return visibleRepos.value.length ? t("repos.recent") : "";
});
</script>

<template>
  <RetroCard :title="t('repos.title')" :eyebrow="eyebrow">
    <template #icon>
      <FolderOpen class="h-5 w-5 text-gitkut-primary" />
    </template>
    <template v-if="editPath" #actions>
      <CardEditLink :href="editPath">{{ t("repos.edit") }}</CardEditLink>
    </template>

    <div v-if="visibleRepos.length" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <RepoCard v-for="repo in visibleRepos" :key="repo.id" :repo="repo" />
    </div>

    <p
      v-else
      class="rounded-lg border border-dashed border-gitkut-line p-4 text-sm text-gitkut-muted"
    >
      {{ t("repos.empty") }}
    </p>
  </RetroCard>
</template>
