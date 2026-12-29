<script setup lang="ts">
import { CornerUpLeft, Flag, Pencil, Trash2 } from "lucide-vue-next";
import { computed, ref } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutNewsItem, NewsItemActions, ReportReason } from "../../types/gitkut";
import { formatGitkutDate } from "../../utils/gitkutDisplay";
import { NEWS_MAX_LENGTH } from "../../utils/news";
import { countCharacters, scrapbookPath } from "../../utils/scraps";
import RetroAvatar from "../retro/RetroAvatar.vue";
import RetroButton from "../retro/RetroButton.vue";
import OpenSiteLink from "./OpenSiteLink.vue";
import TextField from "./TextField.vue";

// What someone told their friends, with what the reader can do about it: change
// or delete their own, answer or report the one of a friend.
const props = withDefaults(
  defineProps<{
    item: GitkutNewsItem;
    mine?: boolean;
    /** When the reader may tell something else, on their own. */
    nextAt?: string | null;
    actions?: NewsItemActions;
  }>(),
  { mine: false, nextAt: null, actions: () => ({}) },
);

const emit = defineEmits<{ reported: [] }>();

const REPORT_REASONS: ReportReason[] = ["spam", "abuse", "other"];

const { t, locale } = useGitkutI18n();

const doing = ref<"edit" | "remove" | "report" | null>(null);
const draft = ref("");
const busy = ref(false);
const error = ref("");

const canSave = computed(() => {
  const length = countCharacters(draft.value);

  return length > 0 && length <= NEWS_MAX_LENGTH && !busy.value;
});

function start(what: "edit" | "remove" | "report") {
  doing.value = doing.value === what ? null : what;
  draft.value = props.item.message;
  error.value = "";
}

async function run(action: Promise<string> | undefined): Promise<boolean> {
  busy.value = true;
  error.value = (await action) ?? "";
  busy.value = false;

  if (error.value) {
    return false;
  }

  doing.value = null;

  return true;
}

async function save() {
  if (canSave.value) {
    await run(props.actions.edit?.(props.item, draft.value));
  }
}

async function report(reason: ReportReason) {
  if (await run(props.actions.report?.(props.item, reason))) {
    emit("reported");
  }
}
</script>

<template>
  <article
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

      <form v-if="doing === 'edit'" class="mt-2 space-y-2" @submit.prevent="save">
        <TextField
          v-model="draft"
          :label="t('news.message')"
          :hint="t('news.edit.hint')"
          :max="NEWS_MAX_LENGTH"
          :disabled="busy"
        />
        <div class="flex flex-wrap justify-end gap-2">
          <RetroButton variant="ghost" size="sm" :disabled="busy" @click="doing = null">
            {{ t("scraps.cancel") }}
          </RetroButton>
          <RetroButton type="submit" size="sm" :disabled="!canSave">
            {{ t("news.edit.save") }}
          </RetroButton>
        </div>
      </form>
      <p
        v-else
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

      <template v-if="mine">
        <p class="mt-2 text-xs text-gitkut-muted">
          {{ t("news.mine") }}
          <template v-if="nextAt">
            {{ t("news.next", { date: formatGitkutDate(nextAt, locale) }) }}
          </template>
        </p>
        <p
          v-if="doing === 'remove'"
          class="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold text-gitkut-muted"
        >
          {{ t("news.deleteConfirm") }}
          <button
            class="gitkut-focus rounded text-gitkut-primaryDark hover:underline"
            type="button"
            :disabled="busy"
            @click="run(actions.remove?.())"
          >
            {{ t("scraps.deleteYes") }}
          </button>
          <button
            class="gitkut-focus rounded hover:underline"
            type="button"
            :disabled="busy"
            @click="doing = null"
          >
            {{ t("scraps.cancel") }}
          </button>
        </p>
        <p
          v-else-if="!doing"
          class="mt-1 flex flex-wrap items-center gap-3 font-mono text-[11px] font-bold text-gitkut-muted"
        >
          <button
            v-if="actions.edit"
            class="gitkut-focus inline-flex items-center gap-1 rounded text-gitkut-primary hover:underline"
            type="button"
            @click="start('edit')"
          >
            <Pencil class="h-3.5 w-3.5" aria-hidden="true" />
            {{ t("news.edit") }}
          </button>
          <button
            v-if="actions.remove"
            class="gitkut-focus inline-flex items-center gap-1 rounded hover:text-gitkut-primaryDark hover:underline"
            type="button"
            @click="start('remove')"
          >
            <Trash2 class="h-3.5 w-3.5" aria-hidden="true" />
            {{ t("scraps.delete") }}
          </button>
        </p>
      </template>

      <p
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
          :aria-expanded="doing === 'report'"
          @click="start('report')"
        >
          <Flag class="h-3.5 w-3.5" aria-hidden="true" />
          {{ t("report.action") }}
        </button>
      </p>

      <div
        v-if="doing === 'report'"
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
            @click="report(reason)"
          >
            {{ t(`report.${reason}`) }}
          </RetroButton>
          <RetroButton variant="ghost" size="sm" :disabled="busy" @click="doing = null">
            {{ t("scraps.cancel") }}
          </RetroButton>
        </div>
      </div>

      <p v-if="error" class="mt-2 text-sm text-gitkut-primaryDark" role="alert">
        {{ error }}
      </p>
    </div>
  </article>
</template>
