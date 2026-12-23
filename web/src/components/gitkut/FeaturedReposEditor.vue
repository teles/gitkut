<script setup lang="ts">
import { ArrowDown, ArrowUp, FolderOpen, Search, Star } from "lucide-vue-next";
import { computed, ref, useId } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutRepo } from "../../types/gitkut";
import { moveItem, PROFILE_LIMITS, searchRepos } from "../../utils/profileEditor";
import RetroBadge from "../retro/RetroBadge.vue";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";

const RESULTS_SHOWN = 6;

const props = defineProps<{
  /** Every public repository, or an empty list when GitHub did not answer. */
  repos: GitkutRepo[];
  unavailable: boolean;
  /** Names of the repositories already chosen, in case GitHub cannot say. */
  chosenNames: { id: number; name: string }[];
  disabled?: boolean;
}>();

const ids = defineModel<number[]>({ required: true });
const { t } = useGitkutI18n();
const searchId = useId();
const query = ref("");
const max = PROFILE_LIMITS.featuredRepos;

const chosen = computed(() =>
  ids.value.map((id) => {
    const repo = props.repos.find((candidate) => candidate.id === id);

    return {
      id,
      name:
        repo?.name ?? props.chosenNames.find((known) => known.id === id)?.name ?? "",
      language: repo?.language ?? null,
      stars: repo?.stars ?? null,
    };
  }),
);
const results = computed(() =>
  searchRepos(props.repos, query.value, ids.value).slice(0, RESULTS_SHOWN),
);
const full = computed(() => ids.value.length >= max);

function add(id: number) {
  if (!full.value) {
    ids.value = [...ids.value, id];
  }
}
</script>

<template>
  <RetroCard :title="t('editProfile.repos')">
    <template #icon>
      <FolderOpen class="h-5 w-5 text-gitkut-primary" />
    </template>
    <template #actions>
      <RetroBadge tone="pink">
        {{ t("editProfile.repos.chosen", { count: ids.length, max }) }}
      </RetroBadge>
    </template>

    <ol v-if="chosen.length" class="space-y-2">
      <li
        v-for="(repo, index) in chosen"
        :key="repo.id"
        class="flex flex-wrap items-center gap-2 rounded-lg border border-gitkut-line bg-gitkut-cardSoft px-3 py-2 shadow-inset"
      >
        <button
          class="gitkut-focus rounded p-1 text-gitkut-muted hover:text-gitkut-primary disabled:opacity-30"
          type="button"
          :disabled="disabled || index === 0"
          :aria-label="t('editProfile.repos.up', { name: repo.name })"
          @click="ids = moveItem(ids, index, -1)"
        >
          <ArrowUp class="h-4 w-4" />
        </button>
        <button
          class="gitkut-focus rounded p-1 text-gitkut-muted hover:text-gitkut-primary disabled:opacity-30"
          type="button"
          :disabled="disabled || index === chosen.length - 1"
          :aria-label="t('editProfile.repos.down', { name: repo.name })"
          @click="ids = moveItem(ids, index, 1)"
        >
          <ArrowDown class="h-4 w-4" />
        </button>
        <span class="min-w-0 break-all font-mono text-sm font-bold">{{
          repo.name
        }}</span>
        <RetroBadge v-if="repo.language" tone="blue">{{ repo.language }}</RetroBadge>
        <span
          v-if="repo.stars !== null"
          class="inline-flex items-center gap-1 text-xs text-gitkut-muted"
        >
          <Star class="h-3.5 w-3.5" />{{ repo.stars }}
        </span>
        <button
          class="gitkut-focus ml-auto rounded text-xs font-bold text-gitkut-primary hover:underline"
          type="button"
          :disabled="disabled"
          :aria-label="t('editProfile.repos.removeNamed', { name: repo.name })"
          @click="ids = ids.filter((id) => id !== repo.id)"
        >
          {{ t("editProfile.repos.remove") }}
        </button>
      </li>
    </ol>
    <p
      v-else
      class="rounded-lg border border-dashed border-gitkut-line p-4 text-sm text-gitkut-muted"
    >
      {{ t("editProfile.repos.none") }}
    </p>

    <div class="mt-4 border-t border-gitkut-lineSoft pt-4">
      <p v-if="unavailable" class="text-sm text-gitkut-muted" role="status">
        {{ t("editProfile.repos.unavailable") }}
      </p>

      <template v-else>
        <label class="sr-only" :for="searchId">{{
          t("editProfile.repos.search")
        }}</label>
        <div class="relative">
          <Search
            class="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gitkut-muted"
            aria-hidden="true"
          />
          <!-- Enter searches as typed; it must not save the whole form. -->
          <input
            :id="searchId"
            v-model="query"
            class="gitkut-focus block w-full rounded-lg border border-gitkut-line bg-white py-2 pl-9 pr-3 text-sm leading-5 shadow-inset"
            type="search"
            :placeholder="t('editProfile.repos.search')"
            @keydown.enter.prevent
          />
        </div>

        <p v-if="full" class="mt-2 text-xs text-gitkut-muted" role="status">
          {{ t("editProfile.repos.full") }}
        </p>

        <ul v-if="results.length" class="mt-2 divide-y divide-gitkut-lineSoft">
          <li
            v-for="repo in results"
            :key="repo.id"
            class="flex flex-wrap items-center gap-2 py-2"
          >
            <span class="min-w-0 break-all font-mono text-sm font-bold">{{
              repo.name
            }}</span>
            <RetroBadge v-if="repo.language" tone="blue">{{
              repo.language
            }}</RetroBadge>
            <span class="inline-flex items-center gap-1 text-xs text-gitkut-muted">
              <Star class="h-3.5 w-3.5" />{{ repo.stars }}
            </span>
            <RetroButton
              class="ml-auto"
              variant="secondary"
              size="sm"
              :disabled="disabled || full"
              :aria-label="t('editProfile.repos.addNamed', { name: repo.name })"
              @click="add(repo.id)"
            >
              {{ t("editProfile.repos.add") }}
            </RetroButton>
          </li>
        </ul>
        <p v-else class="mt-3 text-sm text-gitkut-muted">
          {{ t("editProfile.repos.noResults") }}
        </p>
      </template>
    </div>
  </RetroCard>
</template>
