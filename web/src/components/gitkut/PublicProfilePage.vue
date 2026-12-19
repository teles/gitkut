<script setup lang="ts">
import { computed } from "vue";
import AboutCard from "./AboutCard.vue";
import CommunitiesCard from "./CommunitiesCard.vue";
import DevVibesCard from "./DevVibesCard.vue";
import FeaturedReposCard from "./FeaturedReposCard.vue";
import FriendsCard from "./FriendsCard.vue";
import FriendshipButton from "./FriendshipButton.vue";
import GitkutTopbar from "./GitkutTopbar.vue";
import MoodCard from "./MoodCard.vue";
import OctoRingCard from "./OctoRingCard.vue";
import ProfileCard from "./ProfileCard.vue";
import ScrapsCard from "./ScrapsCard.vue";
import StatsCard from "./StatsCard.vue";
import TrophyCaseCard from "./TrophyCaseCard.vue";
import { canWriteOnScrapbook, friendsPath } from "../../utils/friends";
import { getDisplayName } from "../../utils/gitkutDisplay";
import type {
  FriendshipControl,
  GitkutBadge,
  GitkutFriend,
  GitkutFriendPage,
  GitkutCommunity,
  GitkutMe,
  GitkutProfile,
  GitkutRepo,
  GitkutScrap,
  GitkutUser,
  ScrapActions,
} from "../../types/gitkut";

const props = withDefaults(
  defineProps<{
    user: GitkutUser;
    repos: GitkutRepo[];
    /** The most recent scraps on this page. */
    scraps: GitkutScrap[];
    /** How many scraps the page has in all. */
    totalScraps?: number;
    scrapsFailed?: boolean;
    communities: GitkutCommunity[];
    badges: GitkutBadge[];
    profile?: GitkutProfile | null;
    /** The signed-in person, if any. */
    me?: GitkutMe | null;
    scrapActions?: ScrapActions;
    posting?: boolean;
    postError?: string;
    loading?: boolean;
    /** The first friends of the owner, A to Z. */
    friends?: GitkutFriendPage | null;
    friendsFailed?: boolean;
    /** The viewer's friendship with the owner, when they are not the owner. */
    friendship?: FriendshipControl | null;
    inCommon?: { total: number; friends: GitkutFriend[] } | null;
  }>(),
  {
    friends: null,
    friendsFailed: false,
    friendship: null,
    inCommon: null,
    totalScraps: undefined,
    scrapsFailed: false,
    me: null,
    scrapActions: () => ({}),
    posting: false,
    postError: "",
    loading: false,
    profile: null,
  },
);

defineEmits<{
  login: [];
  logout: [];
  postScrap: [message: string, done: (posted: boolean) => void];
}>();

const mood = computed(() => props.profile?.mood ?? "Hacking");
const currentlyHackingOn = computed(
  () => props.profile?.currentlyHackingOn ?? props.repos[0]?.name ?? "gitkut",
);
const profileViews = computed(
  () => props.user.followers * 7 + props.repos.length * 23 + 200,
);
const slug = computed(() => props.profile?.slug ?? props.user.username);
const profilePath = computed(() => `/${slug.value}`);
const isOwner = computed(
  () => props.me?.username.toLowerCase() === props.user.username.toLowerCase(),
);
const name = computed(() => props.profile?.displayName || getDisplayName(props.user));
const canWrite = computed(() =>
  canWriteOnScrapbook(
    props.profile?.whoCanWrite,
    isOwner.value ? "self" : (props.friendship?.relation ?? null),
  ),
);
</script>

<template>
  <div class="min-h-screen bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar
      :me="me"
      :loading="loading"
      :current="isOwner ? 'profile' : null"
      @login="$emit('login')"
      @logout="$emit('logout')"
    />

    <main
      class="mx-auto grid max-w-gitkut grid-cols-1 gap-4 px-4 py-5 md:px-6 lg:grid-cols-12"
    >
      <aside class="space-y-4 lg:col-span-3">
        <ProfileCard
          :user="user"
          :mood="mood"
          :currently-hacking-on="currentlyHackingOn"
          :profile-views="profileViews"
          :profile-path="profilePath"
        >
          <template v-if="!isOwner" #actions>
            <FriendshipButton
              :control="friendship"
              :signed-in="Boolean(me)"
              :name="name"
              @login="$emit('login')"
            />
          </template>
        </ProfileCard>
        <DevVibesCard />
      </aside>

      <section class="space-y-4 lg:col-span-6">
        <AboutCard :user="user" />
        <div id="repositories">
          <FeaturedReposCard :repos="repos" />
        </div>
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
        <MoodCard :mood="mood" :currently-hacking-on="currentlyHackingOn" />
        <StatsCard :user="user" :repos="repos" />
        <div id="communities">
          <CommunitiesCard :communities="communities" />
        </div>
        <TrophyCaseCard :badges="badges" />
        <OctoRingCard :username="user.username" />
      </aside>
    </main>
  </div>
</template>
