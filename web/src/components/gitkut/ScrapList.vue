<script setup lang="ts">
import { BookMarked, CornerUpLeft, Flag, Trash2 } from "lucide-vue-next";
import { onMounted, ref } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutScrap, ReportReason, ScrapActions } from "../../types/gitkut";
import { formatGitkutDate, formatGitkutDateTime } from "../../utils/gitkutDisplay";
import {
  canDeleteScrap,
  canReplyToScrap,
  canReportScrap,
  canShowOnReadme,
  isNewScrap,
  scrapbookPath,
} from "../../utils/scraps";
import RetroAvatar from "../retro/RetroAvatar.vue";
import RetroButton from "../retro/RetroButton.vue";
import ScrapComposer from "./ScrapComposer.vue";

const props = withDefaults(
  defineProps<{
    scraps: GitkutScrap[];
    /** Whose page these scraps are on. */
    ownerUsername: string;
    /** The signed-in person, if any. */
    viewer?: { username: string } | null;
    /**
     * When the owner last opened their scrapbook. Pass it only to the owner:
     * it marks what is new for them. `undefined` marks nothing.
     */
    seenAt?: string | null;
    actions?: ScrapActions;
  }>(),
  {
    viewer: null,
    seenAt: undefined,
    actions: () => ({}),
  },
);

const { t, locale } = useGitkutI18n();

// The server does not know the reader's time zone, so it prints the day in
// UTC. Once the page is running in the browser, the local day and time replace it.
const inBrowser = ref(false);
onMounted(() => {
  inBrowser.value = true;
});

const replyingTo = ref<string | null>(null);
const confirmingDelete = ref<string | null>(null);
const reporting = ref<string | null>(null);
const busy = ref<string | null>(null);
const REPORT_REASONS: ReportReason[] = ["spam", "abuse", "other"];
const failure = ref<{ id: string; message: string } | null>(null);
const repliedTo = ref<string | null>(null);

function when(scrap: { createdAt: string }): string {
  return inBrowser.value
    ? formatGitkutDateTime(scrap.createdAt, locale.value)
    : formatGitkutDate(scrap.createdAt, locale.value);
}

function isNew(scrap: GitkutScrap): boolean {
  return (
    props.seenAt !== undefined && isNewScrap(scrap, props.seenAt, props.ownerUsername)
  );
}

function startReply(scrap: GitkutScrap) {
  replyingTo.value = replyingTo.value === scrap.id ? null : scrap.id;
  confirmingDelete.value = null;
  reporting.value = null;
  repliedTo.value = null;
  failure.value = null;
}

function askDelete(scrap: GitkutScrap) {
  confirmingDelete.value = scrap.id;
  replyingTo.value = null;
  reporting.value = null;
  failure.value = null;
}

async function sendReply(
  scrap: GitkutScrap,
  message: string,
  done: (posted: boolean) => void,
) {
  if (!props.actions.reply) {
    return;
  }

  busy.value = scrap.id;
  failure.value = null;

  const error = await props.actions.reply(scrap, message);

  busy.value = null;
  done(!error);

  if (error) {
    failure.value = { id: scrap.id, message: error };
    return;
  }

  replyingTo.value = null;
  repliedTo.value = scrap.id;
}

async function confirmDelete(scrap: GitkutScrap) {
  if (!props.actions.remove) {
    return;
  }

  busy.value = scrap.id;
  failure.value = null;

  const error = await props.actions.remove(scrap);

  busy.value = null;

  if (error) {
    failure.value = { id: scrap.id, message: error };
    return;
  }

  confirmingDelete.value = null;
}

function askReport(scrap: GitkutScrap) {
  reporting.value = reporting.value === scrap.id ? null : scrap.id;
  replyingTo.value = null;
  confirmingDelete.value = null;
  failure.value = null;
}

async function toggleReadme(scrap: GitkutScrap) {
  busy.value = scrap.id;
  failure.value = null;

  const error = (await props.actions.readme?.(scrap, !scrap.onReadme)) ?? "";

  busy.value = null;

  if (error) {
    failure.value = { id: scrap.id, message: error };
  }
}

async function sendReport(scrap: GitkutScrap, reason: ReportReason) {
  busy.value = scrap.id;
  failure.value = null;

  const error = (await props.actions.report?.(scrap, reason)) ?? "";

  busy.value = null;

  if (error) {
    failure.value = { id: scrap.id, message: error };
    return;
  }

  reporting.value = null;
}
</script>

<template>
  <ul class="space-y-4">
    <li
      v-for="scrap in scraps"
      :key="scrap.id"
      class="flex gap-3 rounded-lg border bg-gitkut-cardSoft p-3 shadow-inset"
      :class="isNew(scrap) ? 'border-gitkut-pink' : 'border-gitkut-lineSoft'"
    >
      <component
        :is="scrap.authorSlug ? 'a' : 'span'"
        :href="scrap.authorSlug ? `/${scrap.authorSlug}` : undefined"
        class="shrink-0"
        tabindex="-1"
        aria-hidden="true"
      >
        <RetroAvatar
          :src="scrap.authorAvatarUrl"
          alt=""
          :name="scrap.authorName"
          size="sm"
        />
      </component>

      <div class="min-w-0 flex-1">
        <p
          class="flex flex-wrap items-center gap-x-1.5 font-mono text-[11px] font-bold text-gitkut-muted"
        >
          <a
            v-if="scrap.authorSlug"
            class="text-gitkut-primary hover:underline"
            :href="`/${scrap.authorSlug}`"
          >
            {{ scrap.authorName }}
          </a>
          <span v-else class="text-gitkut-ink">{{ scrap.authorName }}</span>
          <span v-if="scrap.authorUsername">@{{ scrap.authorUsername }}</span>
          <span aria-hidden="true">·</span>
          <time class="font-sans font-normal italic" :datetime="scrap.createdAt">
            {{ when(scrap) }}
          </time>
          <span
            v-if="isNew(scrap)"
            class="rounded-full bg-gitkut-primary px-1.5 py-px text-[10px] uppercase tracking-[0.06em] text-white"
          >
            {{ t("scraps.new") }}
          </span>
        </p>

        <p
          v-if="scrap.replyTo"
          class="mt-2 border-l-2 border-gitkut-line pl-2 text-xs leading-5 text-gitkut-muted"
        >
          {{ t("scraps.inReplyTo", { name: scrap.replyTo.authorName }) }}
          <q class="line-clamp-2 break-words italic">{{ scrap.replyTo.message }}</q>
        </p>

        <p
          class="relative mt-2 whitespace-pre-line break-words rounded-lg border border-gitkut-line bg-white p-3 text-sm leading-5 text-gitkut-ink shadow-sm"
        >
          <span
            class="absolute -left-1 top-4 h-2 w-2 rotate-45 border-b border-l border-gitkut-line bg-white"
          />
          {{ scrap.message }}
        </p>

        <ul
          v-if="scrap.replies?.length"
          class="mt-2 space-y-2 border-l-2 border-gitkut-pink pl-3"
        >
          <li v-for="reply in scrap.replies" :key="reply.id">
            <p
              class="flex flex-wrap items-center gap-x-1.5 font-mono text-[11px] font-bold text-gitkut-muted"
            >
              {{ t("scraps.replied", { name: reply.authorName }) }}
              <span aria-hidden="true">·</span>
              <time class="font-sans font-normal italic" :datetime="reply.createdAt">
                {{ when(reply) }}
              </time>
            </p>
            <p
              class="whitespace-pre-line break-words text-sm leading-5 text-gitkut-ink"
            >
              {{ reply.message }}
            </p>
          </li>
        </ul>

        <div
          v-if="
            (actions.reply && canReplyToScrap(scrap, viewer)) ||
            (actions.remove && canDeleteScrap(scrap, viewer, ownerUsername)) ||
            (actions.report && canReportScrap(scrap, viewer)) ||
            (actions.readme && canShowOnReadme(scrap, viewer, ownerUsername))
          "
          class="mt-2 flex flex-wrap items-center gap-3 font-mono text-[11px] font-bold"
        >
          <button
            v-if="actions.reply && canReplyToScrap(scrap, viewer)"
            class="gitkut-focus inline-flex items-center gap-1 rounded text-gitkut-primary hover:underline"
            type="button"
            :aria-expanded="replyingTo === scrap.id"
            @click="startReply(scrap)"
          >
            <CornerUpLeft class="h-3.5 w-3.5" />
            {{ t("scraps.reply") }}
          </button>

          <button
            v-if="actions.readme && canShowOnReadme(scrap, viewer, ownerUsername)"
            class="gitkut-focus inline-flex items-center gap-1 rounded hover:text-gitkut-primaryDark hover:underline"
            :class="scrap.onReadme ? 'text-gitkut-primary' : 'text-gitkut-muted'"
            type="button"
            :disabled="busy === scrap.id"
            @click="toggleReadme(scrap)"
          >
            <BookMarked class="h-3.5 w-3.5" />
            {{ scrap.onReadme ? t("scraps.readme.hide") : t("scraps.readme.show") }}
          </button>

          <template
            v-if="actions.remove && canDeleteScrap(scrap, viewer, ownerUsername)"
          >
            <span
              v-if="confirmingDelete === scrap.id"
              class="inline-flex flex-wrap items-center gap-2 text-gitkut-muted"
            >
              {{ t("scraps.deleteConfirm") }}
              <button
                class="gitkut-focus rounded text-gitkut-primaryDark hover:underline"
                type="button"
                :disabled="busy === scrap.id"
                @click="confirmDelete(scrap)"
              >
                {{ busy === scrap.id ? t("scraps.deleting") : t("scraps.deleteYes") }}
              </button>
              <button
                class="gitkut-focus rounded hover:underline"
                type="button"
                :disabled="busy === scrap.id"
                @click="confirmingDelete = null"
              >
                {{ t("scraps.cancel") }}
              </button>
            </span>
            <button
              v-else
              class="gitkut-focus inline-flex items-center gap-1 rounded text-gitkut-muted hover:text-gitkut-primaryDark hover:underline"
              type="button"
              @click="askDelete(scrap)"
            >
              <Trash2 class="h-3.5 w-3.5" />
              {{ t("scraps.delete") }}
            </button>
          </template>

          <button
            v-if="actions.report && canReportScrap(scrap, viewer)"
            class="gitkut-focus inline-flex items-center gap-1 rounded text-gitkut-muted hover:text-gitkut-primaryDark hover:underline"
            type="button"
            :aria-expanded="reporting === scrap.id"
            @click="askReport(scrap)"
          >
            <Flag class="h-3.5 w-3.5" />
            {{ t("report.action") }}
          </button>
        </div>

        <p
          v-if="
            scrap.onReadme &&
            actions.readme &&
            canShowOnReadme(scrap, viewer, ownerUsername)
          "
          class="mt-2 text-xs text-gitkut-muted"
        >
          {{ t("scraps.readme.shown") }}
          <a
            class="font-bold text-gitkut-primary hover:underline"
            href="/profile/edit#readme"
          >
            {{ t("scraps.readme.getCode") }}
          </a>
        </p>

        <div
          v-if="reporting === scrap.id"
          class="mt-3 rounded-lg border border-gitkut-line bg-white p-3 text-sm"
        >
          <p class="font-bold">{{ t("report.why") }}</p>
          <p class="mt-1 text-xs text-gitkut-muted">
            {{
              viewer?.username.toLowerCase() === ownerUsername.toLowerCase()
                ? t("report.hint.own")
                : t("report.hint")
            }}
          </p>
          <div class="mt-2 flex flex-wrap gap-2">
            <RetroButton
              v-for="reason in REPORT_REASONS"
              :key="reason"
              variant="secondary"
              size="sm"
              :disabled="busy === scrap.id"
              @click="sendReport(scrap, reason)"
            >
              {{ t(`report.${reason}`) }}
            </RetroButton>
            <RetroButton
              variant="ghost"
              size="sm"
              :disabled="busy === scrap.id"
              @click="reporting = null"
            >
              {{ t("scraps.cancel") }}
            </RetroButton>
          </div>
        </div>

        <div v-if="replyingTo === scrap.id && scrap.authorUsername" class="mt-3">
          <ScrapComposer
            signed-in
            compact
            cancellable
            :busy="busy === scrap.id"
            :placeholder="
              t('scraps.replyPlaceholder', { username: scrap.authorUsername })
            "
            :error="failure?.id === scrap.id ? failure.message : ''"
            @submit="(message, done) => sendReply(scrap, message, done)"
            @cancel="replyingTo = null"
          />
          <p class="mt-1 text-xs text-gitkut-muted">{{ t("scraps.replyHint") }}</p>
        </div>

        <p
          v-else-if="failure?.id === scrap.id"
          class="mt-2 text-sm text-gitkut-primaryDark"
          role="alert"
        >
          {{ failure.message }}
        </p>

        <p
          v-if="repliedTo === scrap.id && scrap.authorSlug && scrap.authorUsername"
          class="mt-2 text-xs text-gitkut-muted"
          role="status"
        >
          {{ t("scraps.replySent", { username: scrap.authorUsername }) }}
          <a
            class="font-bold text-gitkut-primary hover:underline"
            :href="scrapbookPath(scrap.authorSlug)"
          >
            {{ t("scraps.seeIt") }}
          </a>
        </p>
      </div>
    </li>
  </ul>
</template>
