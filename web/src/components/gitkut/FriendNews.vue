<script setup lang="ts">
import { CornerUpLeft, Flag, Megaphone, Trash2 } from "lucide-vue-next";
import { computed, ref, useId } from "vue";
import { useGitkutI18n } from "../../i18n";
import type {
  FriendNewsActions,
  GitkutNews,
  GitkutNewsItem,
  GitkutRepo,
  ReportReason,
} from "../../types/gitkut";
import { formatGitkutDate } from "../../utils/gitkutDisplay";
import { newestFirst, NEWS_MAX_LENGTH } from "../../utils/news";
import { countCharacters, scrapbookPath } from "../../utils/scraps";
import RetroAvatar from "../retro/RetroAvatar.vue";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";
import OpenSiteLink from "./OpenSiteLink.vue";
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

const REPORT_REASONS: ReportReason[] = ["spam", "abuse", "other"];

const { t, locale } = useGitkutI18n();
const repoFieldId = useId();

const items = computed(() => (props.news ? newestFirst(props.news) : []));
const writing = ref(false);
const confirming = ref(false);
/** The id of the news being reported. */
const reporting = ref("");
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

function askReport(item: GitkutNewsItem) {
  reporting.value = reporting.value === item.id ? "" : item.id;
  error.value = "";
}

async function report(item: GitkutNewsItem, reason: ReportReason) {
  busy.value = true;
  error.value = (await props.actions.report?.(item, reason)) ?? "";
  busy.value = false;

  if (!error.value) {
    reporting.value = "";
    reported.value = true;
  }
}

async function remove() {
  busy.value = true;
  error.value = (await props.actions.remove?.()) ?? "";
  busy.value = false;

  if (!error.value) {
    confirming.value = false;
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
      <li
        v-for="item in items"
        :key="item.id"
        class="flex gap-3 rounded-lg border border-gitkut-lineSoft bg-gitkut-cardSoft p-3 shadow-inset"
      >
        <RetroAvatar
          class="shrink-0"
          :src="item.person.avatarUrl"
          alt=""
          :name="item.person.name"
          size="sm"
        />
        <div class="min-w-0 flex-1">
          <p
            class="flex flex-wrap items-center gap-x-1.5 font-mono text-[11px] font-bold text-gitkut-muted"
          >
            <a
              v-if="item.person.slug"
              class="text-gitkut-primary hover:underline"
              :href="`/${item.person.slug}`"
              >{{ item.person.name }}</a
            >
            <span v-else class="text-gitkut-ink">{{ item.person.name }}</span>
            <span aria-hidden="true">·</span>
            <time class="font-sans font-normal italic" :datetime="item.createdAt">
              {{ formatGitkutDate(item.createdAt, locale) }}
            </time>
          </p>

          <p
            class="mt-1 whitespace-pre-line break-words text-sm leading-5 text-gitkut-ink"
          >
            {{ item.message }}
          </p>

          <div
            class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gitkut-line bg-white px-3 py-2"
          >
            <a
              class="gitkut-focus min-w-0 break-all rounded font-mono text-sm font-bold text-gitkut-primary hover:underline"
              :href="item.repo.url"
              target="_blank"
              rel="noreferrer"
              >{{ item.repo.name }}</a
            >
            <OpenSiteLink
              v-if="item.repo.siteUrl"
              :href="item.repo.siteUrl"
              :name="item.repo.name"
            />
          </div>

          <div
            v-if="item.mine"
            class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gitkut-muted"
          >
            <span>
              {{ t("news.mine") }}
              <template v-if="news?.nextAt">
                {{ t("news.next", { date: formatGitkutDate(news.nextAt, locale) }) }}
              </template>
            </span>
            <button
              v-if="actions.remove && !confirming"
              class="gitkut-focus inline-flex items-center gap-1 rounded font-mono text-[11px] font-bold hover:text-gitkut-primaryDark hover:underline"
              type="button"
              @click="confirming = true"
            >
              <Trash2 class="h-3.5 w-3.5" aria-hidden="true" />
              {{ t("scraps.delete") }}
            </button>
            <span
              v-else-if="confirming"
              class="inline-flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold"
            >
              {{ t("news.deleteConfirm") }}
              <button
                class="gitkut-focus rounded text-gitkut-primaryDark hover:underline"
                type="button"
                :disabled="busy"
                @click="remove"
              >
                {{ t("scraps.deleteYes") }}
              </button>
              <button
                class="gitkut-focus rounded hover:underline"
                type="button"
                :disabled="busy"
                @click="confirming = false"
              >
                {{ t("scraps.cancel") }}
              </button>
            </span>
          </div>
          <div
            v-else
            class="mt-2 flex flex-wrap items-center gap-3 font-mono text-[11px] font-bold"
          >
            <a
              v-if="item.person.slug"
              class="gitkut-focus inline-flex items-center gap-1 rounded text-gitkut-primary hover:underline"
              :href="scrapbookPath(item.person.slug)"
            >
              <CornerUpLeft class="h-3.5 w-3.5" aria-hidden="true" />
              {{ t("news.scrap") }}
            </a>
            <button
              v-if="actions.report"
              class="gitkut-focus inline-flex items-center gap-1 rounded text-gitkut-muted hover:text-gitkut-primaryDark hover:underline"
              type="button"
              :aria-expanded="reporting === item.id"
              @click="askReport(item)"
            >
              <Flag class="h-3.5 w-3.5" aria-hidden="true" />
              {{ t("report.action") }}
            </button>
          </div>

          <div
            v-if="reporting === item.id"
            class="mt-3 rounded-lg border border-gitkut-line bg-white p-3 text-sm"
          >
            <p class="font-bold">{{ t("news.report.why") }}</p>
            <p class="mt-1 text-xs text-gitkut-muted">{{ t("news.report.hint") }}</p>
            <div class="mt-2 flex flex-wrap gap-2">
              <RetroButton
                v-for="reason in REPORT_REASONS"
                :key="reason"
                variant="secondary"
                size="sm"
                :disabled="busy"
                @click="report(item, reason)"
              >
                {{ t(`report.${reason}`) }}
              </RetroButton>
              <RetroButton
                variant="ghost"
                size="sm"
                :disabled="busy"
                @click="reporting = ''"
              >
                {{ t("scraps.cancel") }}
              </RetroButton>
            </div>
          </div>
        </div>
      </li>
    </ul>

    <p v-if="error" class="mt-3 text-sm text-gitkut-primaryDark" role="alert">
      {{ error }}
    </p>
  </RetroCard>
</template>
