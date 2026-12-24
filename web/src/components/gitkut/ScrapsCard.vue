<script setup lang="ts">
import { computed } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { FriendshipFailure, GitkutScrap, ScrapActions } from "../../types/gitkut";
import { scrapbookPath } from "../../utils/scraps";
import RetroCard from "../retro/RetroCard.vue";
import FriendshipFailedNote from "./FriendshipFailedNote.vue";
import ScrapComposer from "./ScrapComposer.vue";
import ReportedNote from "./ReportedNote.vue";
import ScrapList from "./ScrapList.vue";
import SilkIcon from "./SilkIcon.vue";
import EmptyNote from "./EmptyNote.vue";

const props = withDefaults(
  defineProps<{
    /** The most recent scraps on this page. */
    scraps: GitkutScrap[];
    /** How many scraps the page has in all. */
    total?: number;
    /** The owner of the page. */
    username: string;
    slug?: string;
    viewer?: { username: string } | null;
    actions?: ScrapActions;
    posting?: boolean;
    postError?: string;
    /** The scraps could not be read from the API. */
    loadFailed?: boolean;
    /**
     * The owner keeps the scrapbook for friends and the viewer is not one:
     * the box is replaced by a note that says so.
     */
    friendsOnly?: boolean;
    /**
     * Whether the viewer is a friend could not be found out, and here it
     * decides if they may write: the note says that instead, and asks again.
     */
    friendshipFailure?: FriendshipFailure | null;
    /** The viewer blocked the owner of the page. */
    blocked?: boolean;
    /** The viewer has just reported a scrap. */
    reported?: boolean;
    /** The owner's name, for that note. */
    ownerName?: string;
  }>(),
  {
    total: undefined,
    slug: "",
    viewer: null,
    actions: () => ({}),
    posting: false,
    postError: "",
    loadFailed: false,
    friendsOnly: false,
    friendshipFailure: null,
    blocked: false,
    reported: false,
    ownerName: "",
  },
);

defineEmits<{
  post: [message: string, done: (posted: boolean) => void];
  login: [];
}>();

const { t } = useGitkutI18n();

const count = computed(() => props.total ?? props.scraps.length);
const isOwner = computed(
  () => props.viewer?.username.toLowerCase() === props.username.toLowerCase(),
);
</script>

<template>
  <RetroCard :title="t('scraps.recentTitle')">
    <template #icon>
      <SilkIcon name="comments" />
    </template>
    <template v-if="count > 0" #actions>
      <a
        class="text-xs font-bold text-gitkut-primary hover:underline"
        :href="scrapbookPath(slug || username)"
      >
        {{ t("scraps.viewAll", { count }) }}
      </a>
    </template>

    <p
      v-if="loadFailed"
      class="rounded-lg border border-dashed border-gitkut-line p-4 text-sm text-gitkut-muted"
      role="alert"
    >
      {{ t("scraps.loadError") }}
    </p>

    <ReportedNote v-if="reported" />

    <ScrapList
      v-if="!loadFailed && scraps.length"
      :scraps="scraps"
      :owner-username="username"
      :viewer="viewer"
      :actions="actions"
    />

    <EmptyNote v-else-if="!loadFailed" icon="comments">{{
      t("scraps.empty")
    }}</EmptyNote>

    <div class="mt-4 border-t border-gitkut-lineSoft pt-4">
      <div
        v-if="viewer && blocked"
        class="rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-4 text-sm text-gitkut-muted"
      >
        <p class="font-bold">{{ t("block.blocked") }}</p>
        <p class="mt-1">{{ t("block.cannotWrite") }}</p>
      </div>
      <FriendshipFailedNote
        v-else-if="viewer && friendshipFailure"
        :failure="friendshipFailure"
        :name="ownerName || `@${username}`"
      />
      <div
        v-else-if="viewer && friendsOnly"
        class="rounded-lg border border-gitkut-yellowLine bg-gitkut-yellow p-4 text-sm text-[#554245] shadow-inset"
      >
        <p class="font-bold">
          {{ t("scraps.friendsOnly", { name: ownerName || `@${username}` }) }}
        </p>
        <p class="mt-1">{{ t("scraps.friendsOnly.hint") }}</p>
        <div v-if="$slots.friendship" class="mt-3"><slot name="friendship" /></div>
      </div>
      <ScrapComposer
        v-else
        :signed-in="Boolean(viewer)"
        :busy="posting"
        :error="postError"
        :note="isOwner ? '' : t('scraps.readme.note')"
        :placeholder="
          isOwner ? t('scraps.placeholderOwn') : t('scraps.placeholder', { username })
        "
        @submit="(message, done) => $emit('post', message, done)"
        @login="$emit('login')"
      />
    </div>
  </RetroCard>
</template>
