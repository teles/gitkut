<script setup lang="ts">
import { Megaphone } from "lucide-vue-next";
import { computed, ref, useId } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { FriendNewsActions, GitkutNews, GitkutRepo } from "../../types/gitkut";
import { newestFirst, NEWS_MAX_LENGTH } from "../../utils/news";
import { countCharacters } from "../../utils/scraps";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";
import NewsItem from "./NewsItem.vue";
import SilkIcon from "./SilkIcon.vue";
import TextField from "./TextField.vue";

// What friends told about their projects, and the form to tell them something.
// With no news it is a single line, and nothing at all for whoever has no
// friends to tell.
const props = withDefaults(
  defineProps<{
    news: GitkutNews | null;
    hasFriends?: boolean;
    actions?: FriendNewsActions;
  }>(),
  { hasFriends: true, actions: () => ({}) },
);

const { t } = useGitkutI18n();
const repoFieldId = useId();

const items = computed(() => (props.news ? newestFirst(props.news) : []));
const writing = ref(false);
/** Something was reported on this visit, and is gone from the list. */
const reported = ref(false);
const busy = ref(false);
const error = ref("");
const repos = ref<GitkutRepo[] | null>(null);
const repoId = ref<number | null>(null);
const message = ref("");

const canTell = computed(
  () =>
    Boolean(props.news && props.actions.tell) &&
    props.hasFriends &&
    !props.news?.nextAt,
);
const chosen = computed(() => repos.value?.find(({ id }) => id === repoId.value));
const canSubmit = computed(() => {
  const length = countCharacters(message.value);

  return (
    Boolean(chosen.value) && length > 0 && length <= NEWS_MAX_LENGTH && !busy.value
  );
});

async function startWriting() {
  writing.value = true;
  error.value = "";

  if (!repos.value?.length) {
    repos.value = null;
    repos.value = (await props.actions.loadRepos?.()) ?? [];
  }
}

async function submit() {
  if (!canSubmit.value || repoId.value === null) {
    return;
  }

  busy.value = true;
  error.value = (await props.actions.tell?.(repoId.value, message.value)) ?? "";
  busy.value = false;

  if (!error.value) {
    writing.value = false;
    message.value = "";
    repoId.value = null;
  }
}
</script>

<template>
  <p
    v-if="!items.length && !writing && !reported && canTell"
    class="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-gitkut-line p-3 text-sm text-gitkut-muted"
  >
    <SilkIcon name="newspaper" />
    <span class="flex-1">{{ t("news.invite") }}</span>
    <RetroButton variant="secondary" size="sm" @click="startWriting">
      <Megaphone class="h-3.5 w-3.5" aria-hidden="true" />
      {{ t("news.tell") }}
    </RetroButton>
  </p>

  <RetroCard v-else-if="items.length || writing || reported" :title="t('news.title')">
    <template #icon><SilkIcon name="newspaper" /></template>
    <template v-if="canTell && !writing" #actions>
      <RetroButton variant="secondary" size="sm" @click="startWriting">
        <Megaphone class="h-3.5 w-3.5" aria-hidden="true" />
        {{ t("news.tell") }}
      </RetroButton>
    </template>

    <form
      v-if="writing"
      class="space-y-3 rounded-lg border border-gitkut-pink bg-gitkut-cardSoft p-3 shadow-inset"
      :class="{ 'mb-4': items.length }"
      @submit.prevent="submit"
    >
      <div>
        <label class="text-sm font-bold text-gitkut-ink" :for="repoFieldId">
          {{ t("news.repo") }}
        </label>
        <select
          :id="repoFieldId"
          v-model="repoId"
          class="gitkut-focus mt-1 block w-full rounded-lg border border-gitkut-line bg-white px-3 py-2 text-sm leading-5 shadow-inset"
          :disabled="busy || !repos?.length"
        >
          <option :value="null">
            {{ t(repos ? "news.repo.choose" : "news.repo.loading") }}
          </option>
          <option v-for="repo in repos ?? []" :key="repo.id" :value="repo.id">
            {{ repo.name }}
          </option>
        </select>
        <p v-if="repos && !repos.length" class="mt-1 text-xs text-gitkut-muted">
          {{ t("news.repo.none") }}
        </p>
        <p v-else-if="chosen" class="mt-1 break-all text-xs text-gitkut-muted">
          {{
            chosen.siteUrl
              ? t("news.repo.site", { url: chosen.siteUrl })
              : t("news.repo.noSite")
          }}
        </p>
      </div>

      <TextField
        v-model="message"
        :label="t('news.message')"
        :placeholder="t('news.message.placeholder')"
        :hint="t('news.message.hint')"
        :max="NEWS_MAX_LENGTH"
        :disabled="busy"
      />

      <div class="flex flex-wrap justify-end gap-2">
        <RetroButton
          variant="ghost"
          size="sm"
          :disabled="busy"
          @click="writing = false"
        >
          {{ t("scraps.cancel") }}
        </RetroButton>
        <RetroButton type="submit" size="sm" :disabled="!canSubmit">
          {{ t(busy ? "news.telling" : "news.tell") }}
        </RetroButton>
      </div>
    </form>

    <p
      v-if="reported"
      class="rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-3 text-sm text-gitkut-muted"
      :class="{ 'mb-4': items.length }"
      role="status"
    >
      {{ t("news.reported") }}
    </p>

    <ul v-if="items.length" class="space-y-4">
      <li v-for="item in items" :key="item.id">
        <NewsItem
          :item="item"
          :mine="item.mine"
          :next-at="news?.nextAt"
          :actions="actions"
          @reported="reported = true"
        />
      </li>
    </ul>

    <p v-if="error" class="mt-3 text-sm text-gitkut-primaryDark" role="alert">
      {{ error }}
    </p>
  </RetroCard>
</template>
