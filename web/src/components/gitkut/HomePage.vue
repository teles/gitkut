<script setup lang="ts">
import { Link as LinkIcon } from "lucide-vue-next";
import { computed } from "vue";
import { useGitkutI18n } from "../../i18n";
import type {
  FriendNewsActions,
  GitkutFriendPage,
  GitkutMe,
  GitkutNews,
  GitkutRepoStats,
  GitkutScrap,
  ScrapActions,
} from "../../types/gitkut";
import { blogPostPath, type BlogPostSummary } from "../../utils/blog";
import { getDisplayName } from "../../utils/gitkutDisplay";
import { scrapbookPath } from "../../utils/scraps";
import { TESTIMONIALS_PATH } from "../../utils/testimonials";
import RetroAvatar from "../retro/RetroAvatar.vue";
import RetroCard from "../retro/RetroCard.vue";
import ShareLink from "./ShareLink.vue";
import FriendNews from "./FriendNews.vue";
import FriendsCard from "./FriendsCard.vue";
import GitkutTopbar from "./GitkutTopbar.vue";
import ReportedNote from "./ReportedNote.vue";
import ScrapList from "./ScrapList.vue";
import StatsCard from "./StatsCard.vue";
import EmptyNote from "./EmptyNote.vue";
import SilkIcon from "./SilkIcon.vue";
import GitkutFooter from "./GitkutFooter.vue";

const props = withDefaults(
  defineProps<{
    me: GitkutMe;
    repoStats: GitkutRepoStats | null;
    /** The latest scraps on the person's own page. */
    scraps: GitkutScrap[];
    /** How many scraps their page has in all. */
    totalScraps?: number;
    scrapsFailed?: boolean;
    /** Today's fortune, already in the reader's language. */
    fortune: string;
    actions?: ScrapActions;
    /** The person has just reported a scrap. */
    reported?: boolean;
    loading?: boolean;
    /** The person's first friends, A to Z. */
    friends?: GitkutFriendPage | null;
    friendsFailed?: boolean;
    /** What friends told about their projects. Null when it could not be read. */
    news?: GitkutNews | null;
    newsActions?: FriendNewsActions;
    /** The newest post of the blog. */
    latestPost?: BlogPostSummary | null;
  }>(),
  {
    friends: null,
    friendsFailed: false,
    news: null,
    newsActions: () => ({}),
    latestPost: null,
    totalScraps: undefined,
    scrapsFailed: false,
    reported: false,
    actions: () => ({}),
    loading: false,
  },
);

defineEmits<{
  refresh: [];
  logout: [];
}>();

const { t, locale } = useGitkutI18n();

const name = computed(() => getDisplayName(props.me));
const total = computed(() => props.totalScraps ?? props.scraps.length);
const scrapsTitle = computed(() =>
  props.me.newScraps > 0
    ? t("home.newScraps", { count: props.me.newScraps })
    : t("home.latestScraps"),
);
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar
      :me="me"
      :loading="loading"
      current="home"
      refreshable
      @refresh="$emit('refresh')"
      @logout="$emit('logout')"
    />

    <main
      class="mx-auto w-full grid max-w-gitkut grid-cols-1 gap-4 px-4 py-5 md:px-6 lg:grid-cols-12"
    >
      <aside class="space-y-4 lg:col-span-3">
        <RetroCard>
          <div class="flex flex-col items-center text-center">
            <RetroAvatar
              :src="me.avatarUrl"
              :alt="t('profile.avatarAlt', { name })"
              :name="name"
              size="md"
            />
            <h1 class="mt-3 text-xl font-bold leading-6 text-gitkut-ink">{{ name }}</h1>
            <p class="text-sm text-gitkut-muted">@{{ me.username }}</p>
          </div>

          <div class="mt-4 border-t border-gitkut-lineSoft pt-4">
            <p
              class="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-gitkut-muted"
            >
              {{ t("home.yourPage") }}
            </p>
            <p class="mt-1 flex items-center gap-2 text-sm">
              <LinkIcon class="h-4 w-4 shrink-0 text-gitkut-muted" />
              <a
                class="min-w-0 break-all font-bold text-gitkut-primary hover:underline"
                :href="`/${me.slug}`"
              >
                gitkut.com/{{ me.slug }}
              </a>
            </p>
            <p class="mt-2 text-xs leading-5 text-gitkut-muted">
              {{ t("home.yourPage.hint") }}
            </p>
            <div class="mt-3">
              <ShareLink :path="`/${me.slug}`" mine />
            </div>
          </div>
        </RetroCard>
      </aside>

      <section class="space-y-4 lg:col-span-6">
        <p
          v-if="me.friendRequests > 0"
          class="flex flex-wrap items-center gap-3 rounded-lg border border-gitkut-pink bg-gitkut-pinkSoft p-4 text-sm font-bold text-gitkut-primaryDark"
        >
          <SilkIcon name="group" :size="24" />
          <span class="flex-1">
            {{ t("home.friendRequests", { count: me.friendRequests }) }}
          </span>
          <a class="text-gitkut-primary underline" href="/friends">
            {{ t("home.friendRequests.see") }}
          </a>
        </p>

        <p
          v-if="me.newTestimonials > 0"
          class="flex flex-wrap items-center gap-3 rounded-lg border border-gitkut-pink bg-gitkut-pinkSoft p-4 text-sm font-bold text-gitkut-primaryDark"
        >
          <SilkIcon name="heart" :size="24" />
          <span class="flex-1">
            {{ t("home.testimonials", { count: me.newTestimonials }) }}
          </span>
          <a class="text-gitkut-primary underline" :href="TESTIMONIALS_PATH">
            {{ t("testimonials.manage") }}
          </a>
        </p>

        <p
          class="flex items-start gap-3 rounded-lg border border-gitkut-yellowLine bg-gitkut-yellow p-4 text-sm leading-5 text-[#554245] shadow-inset"
        >
          <SilkIcon name="rainbow" :size="24" />
          <span>
            <strong class="font-bold">{{ t("home.fortune") }}</strong>
            {{ fortune }}
          </span>
        </p>

        <p v-if="latestPost" class="px-1 text-sm text-gitkut-muted">
          <strong class="font-bold">{{ t("home.blog") }}</strong>
          {{ " " }}
          <a
            class="gitkut-focus rounded font-bold text-gitkut-primary hover:underline"
            :href="blogPostPath(latestPost.slug, locale)"
            >{{ latestPost.title }}</a
          >
        </p>

        <RetroCard :title="scrapsTitle">
          <template #icon>
            <SilkIcon :name="me.newScraps > 0 ? 'email' : 'comments'" />
          </template>
          <template v-if="total > 0" #actions>
            <a
              class="text-xs font-bold text-gitkut-primary hover:underline"
              :href="scrapbookPath(me.slug)"
            >
              {{ t("scraps.viewAll", { count: total }) }}
            </a>
          </template>

          <p
            v-if="scrapsFailed"
            class="rounded-lg border border-dashed border-gitkut-line p-4 text-sm text-gitkut-muted"
            role="alert"
          >
            {{ t("scraps.loadError") }}
          </p>

          <ReportedNote v-if="reported" />

          <ScrapList
            v-if="!scrapsFailed && scraps.length"
            :scraps="scraps"
            :owner-username="me.username"
            :viewer="me"
            :seen-at="me.scrapsSeenAt"
            :actions="actions"
          />

          <EmptyNote v-else-if="!scrapsFailed" icon="comments">
            <p class="font-bold text-gitkut-ink">{{ t("home.noScraps") }}</p>
            <p class="mt-1">{{ t("home.noScraps.hint") }}</p>
          </EmptyNote>
        </RetroCard>

        <FriendNews
          :news="news"
          :has-friends="!friends || friends.total > 0"
          :actions="newsActions"
        />
      </section>

      <aside class="space-y-4 lg:col-span-3">
        <FriendsCard :friends="friends" :failed="friendsFailed" all-path="/friends" />
        <StatsCard :user="me" :repo-stats="repoStats" />
      </aside>
    </main>
    <GitkutFooter />
  </div>
</template>
