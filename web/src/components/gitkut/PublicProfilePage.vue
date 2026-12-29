<script setup lang="ts">
import { Pencil } from "lucide-vue-next";
import { computed } from "vue";
import { useGitkutI18n } from "../../i18n";
import RetroButton from "../retro/RetroButton.vue";
import AboutCard from "./AboutCard.vue";
import BlockButton from "./BlockButton.vue";
import ComplimentsCard from "./ComplimentsCard.vue";
import FeaturedReposCard from "./FeaturedReposCard.vue";
import FriendsCard from "./FriendsCard.vue";
import FriendshipButton from "./FriendshipButton.vue";
import GitkutTopbar from "./GitkutTopbar.vue";
import ProfileCard from "./ProfileCard.vue";
import ProfileNewsCard from "./ProfileNewsCard.vue";
import ReadmeCard from "./ReadmeCard.vue";
import ReadmeInvite from "./ReadmeInvite.vue";
import ScrapsCard from "./ScrapsCard.vue";
import StatsCard from "./StatsCard.vue";
import StickyColumn from "./StickyColumn.vue";
import TestimonialsCard from "./TestimonialsCard.vue";
import {
  canWriteOnScrapbook,
  friendsPath,
  mayWriteIsUnknown,
} from "../../utils/friends";
import { getDisplayName } from "../../utils/gitkutDisplay";
import { EDIT_PROFILE_PATH } from "../../utils/profileEditor";
import type {
  ComplimentsControl,
  FriendshipControl,
  FriendshipFailure,
  GitkutCompliments,
  GitkutFriend,
  GitkutFriendPage,
  GitkutMe,
  GitkutNewsItem,
  GitkutProfile,
  GitkutReadme,
  GitkutRepo,
  GitkutRepoStats,
  GitkutScrap,
  GitkutTestimonialPage,
  GitkutUser,
  NewsItemActions,
  ScrapActions,
} from "../../types/gitkut";
import GitkutFooter from "./GitkutFooter.vue";

const props = withDefaults(
  defineProps<{
    user: GitkutUser;
    /** The most recently updated repositories. */
    repos: GitkutRepo[];
    /** The ones the owner chose. */
    featuredRepos?: GitkutRepo[];
    repoStats?: GitkutRepoStats | null;
    /** The README of the owner's .gitkut repository, if they have one. */
    readme?: GitkutReadme | null;
    /** GitHub answered that they have none, so the owner is told they can. */
    readmeMissing?: boolean;
    /** The most recent scraps on this page. */
    scraps: GitkutScrap[];
    /** How many scraps the page has in all. */
    totalScraps?: number;
    scrapsFailed?: boolean;
    profile?: GitkutProfile | null;
    /** The signed-in person, if any. */
    me?: GitkutMe | null;
    scrapActions?: ScrapActions;
    posting?: boolean;
    postError?: string;
    reported?: boolean;
    loading?: boolean;
    /** The first friends of the owner, A to Z. */
    friends?: GitkutFriendPage | null;
    friendsFailed?: boolean;
    /** The viewer's friendship with the owner, when they are not the owner. */
    friendship?: FriendshipControl | null;
    /** That friendship could not be looked up, which is not "not friends". */
    friendshipFailure?: FriendshipFailure | null;
    inCommon?: { total: number; friends: GitkutFriend[] } | null;
    /** What the owner told their friends, when the viewer may see it. */
    news?: GitkutNewsItem | null;
    newsActions?: NewsItemActions;
    /** What friends say about the owner. */
    compliments?: GitkutCompliments;
    /** For the viewer to say it too, when they are friends. */
    complimentsControl?: ComplimentsControl | null;
    /** The last testimonials the owner accepted, or null when they did not load. */
    testimonials?: GitkutTestimonialPage | null;
  }>(),
  {
    featuredRepos: () => [],
    repoStats: null,
    readme: null,
    readmeMissing: false,
    friends: null,
    friendsFailed: false,
    friendship: null,
    friendshipFailure: null,
    inCommon: null,
    news: null,
    newsActions: () => ({}),
    compliments: undefined,
    complimentsControl: null,
    testimonials: null,
    totalScraps: undefined,
    scrapsFailed: false,
    me: null,
    scrapActions: () => ({}),
    posting: false,
    postError: "",
    reported: false,
    loading: false,
    profile: null,
  },
);

defineEmits<{
  login: [];
  logout: [];
  postScrap: [message: string, done: (posted: boolean) => void];
}>();

const { t } = useGitkutI18n();
const slug = computed(() => props.profile?.slug ?? props.user.username);
const profilePath = computed(() => `/${slug.value}`);
const isOwner = computed(
  () => props.me?.username.toLowerCase() === props.user.username.toLowerCase(),
);
const isFriend = computed(
  () => !isOwner.value && props.friendship?.relation === "friends",
);
const name = computed(() => props.profile?.displayName || getDisplayName(props.user));
const canWrite = computed(() =>
  canWriteOnScrapbook(
    props.profile?.whoCanWrite,
    isOwner.value ? "self" : (props.friendship?.relation ?? null),
  ),
);
const mayWriteUnknown = computed(() =>
  mayWriteIsUnknown(props.profile?.whoCanWrite, Boolean(props.friendshipFailure)),
);
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar
      :me="me"
      :loading="loading"
      :current="isOwner ? 'profile' : null"
      @login="$emit('login')"
      @logout="$emit('logout')"
    />

    <main
      class="mx-auto w-full grid max-w-gitkut grid-cols-1 gap-4 px-4 py-5 md:px-6 lg:grid-cols-12"
    >
      <StickyColumn class="space-y-4 lg:col-span-3">
        <ProfileCard
          :user="user"
          :mood="profile?.mood"
          :currently-hacking-on="profile?.currentlyHackingOn ?? ''"
          :links="profile?.links"
          :compliments="compliments"
          :profile-path="profilePath"
          :mine="isOwner"
        >
          <template #actions>
            <RetroButton v-if="isOwner" :href="EDIT_PROFILE_PATH" block>
              <Pencil class="h-4 w-4" />
              {{ t("profile.edit") }}
            </RetroButton>
            <FriendshipButton
              v-else
              :control="friendship"
              :failure="friendshipFailure"
              :signed-in="Boolean(me)"
              :name="name"
              @login="$emit('login')"
            />
          </template>
          <template v-if="friendship && !isOwner" #after>
            <BlockButton :control="friendship" :name="name" />
          </template>
        </ProfileCard>
        <ComplimentsCard
          v-if="complimentsControl && !isOwner"
          :control="complimentsControl"
          :name="name"
        />
      </StickyColumn>

      <section class="space-y-4 lg:col-span-6">
        <AboutCard :user="user" :edit-path="isOwner ? EDIT_PROFILE_PATH : undefined" />
        <ReadmeCard v-if="readme" :readme="readme" :username="user.username" />
        <ReadmeInvite v-else-if="isOwner && readmeMissing" />
        <ProfileNewsCard :news="news" :mine="isOwner" :actions="newsActions" />
        <div id="repositories">
          <FeaturedReposCard
            :repos="repos"
            :featured="featuredRepos"
            :owner-name="name"
            :edit-path="isOwner ? `${EDIT_PROFILE_PATH}#repositories` : undefined"
          />
        </div>
        <TestimonialsCard
          v-if="isOwner || isFriend || testimonials?.total"
          :testimonials="testimonials"
          :slug="slug"
          :mine="isOwner"
          :can-write="isFriend"
        />
        <div id="scrapbook">
          <ScrapsCard
            :scraps="scraps"
            :total="totalScraps"
            :load-failed="scrapsFailed"
            :username="user.username"
            :slug="slug"
            :viewer="me"
            :actions="scrapActions"
            :posting="posting"
            :post-error="postError"
            :friends-only="!canWrite"
            :friendship-failure="mayWriteUnknown ? friendshipFailure : null"
            :blocked="friendship?.relation === 'blocked'"
            :reported="reported"
            :owner-name="name"
            @post="(message, done) => $emit('postScrap', message, done)"
            @login="$emit('login')"
          />
        </div>
      </section>

      <aside class="space-y-4 lg:col-span-3">
        <div id="friends">
          <FriendsCard
            :friends="friends"
            :failed="friendsFailed"
            :all-path="friendsPath(slug)"
            :in-common="isOwner ? null : inCommon"
          />
        </div>
        <StatsCard :user="user" :repo-stats="repoStats" />
      </aside>
    </main>
    <GitkutFooter />
  </div>
</template>
