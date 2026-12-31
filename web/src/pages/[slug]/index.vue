<script setup lang="ts">
import { LogIn } from "lucide-vue-next";
import GitkutNotice from "../../components/gitkut/GitkutNotice.vue";
import GitkutProfilePageSkeleton from "../../components/gitkut/GitkutProfilePageSkeleton.vue";
import PublicProfilePage from "../../components/gitkut/PublicProfilePage.vue";
import RetroButton from "../../components/retro/RetroButton.vue";
import { useGitkutI18n } from "../../i18n";
import { getReadme, getTestimonials } from "../../services/gitkutApi";
import { profileShareMeta } from "../../utils/share";

// The profile shows the latest few scraps and friends; their own pages have
// them all.
const PROFILE_SCRAPS = 5;
const PROFILE_FRIENDS = 9;
const PROFILE_TESTIMONIALS = 3;

const { t } = useGitkutI18n();
const session = useGitkutSession();
const publicProfile = usePublicProfile();
const scrapbook = useScrapbook({
  key: `profile-scraps-${publicProfile.slug ?? "none"}`,
  slug: publicProfile.slug ?? "",
  limit: PROFILE_SCRAPS,
});

const friendList = useFriendList({
  key: `profile-friends-${publicProfile.slug ?? "none"}`,
  slug: publicProfile.slug ?? "",
  limit: PROFILE_FRIENDS,
});

// Without it the page is complete all the same. Not having one is not the same
// as failing to ask: only the first is worth telling the owner about.
const readmeRequest = useAsyncData(
  `profile-readme-${publicProfile.slug ?? "none"}`,
  () =>
    publicProfile.slug
      ? getReadme(publicProfile.slug, { apiUrl: session.apiUrl }).then(
          (readme) => ({ readme, missing: !readme }),
          () => null,
        )
      : Promise.resolve(null),
);

const requestHeaders = useRequestHeaders(["cookie"]);
const testimonialsRequest = useAsyncData(
  `profile-testimonials-${publicProfile.slug ?? "none"}`,
  () =>
    publicProfile.slug
      ? getTestimonials(publicProfile.slug, {
          apiUrl: session.apiUrl,
          headers: requestHeaders,
          limit: PROFILE_TESTIMONIALS,
        }).catch(() => null)
      : Promise.resolve(null),
);

await Promise.all([
  readmeRequest,
  testimonialsRequest,
  session.ready,
  publicProfile.ready,
  scrapbook.ready,
  friendList.ready,
]);

const { me, signingOut, signIn, signOut } = session;
const { profile, status, loading, slug } = publicProfile;
const { data: scraps, failed: scrapsFailed, posting, postError } = scrapbook;
const { data: friends, failed: friendsFailed } = friendList;

const isOwner = computed(
  () => me.value?.username.toLowerCase() === profile.value?.user.username.toLowerCase(),
);

// Only someone signed in, looking at another person's page, has a friendship
// with them to show.
const friendship = useFriendship({
  key: `friendship-${slug ?? "none"}`,
  slug: slug ?? "",
  username: () => profile.value?.user.username ?? "",
  enabled: Boolean(me.value && profile.value && !isOwner.value),
  onChange(before, after) {
    if (before === "received" && me.value) {
      me.value = {
        ...me.value,
        friendRequests: Math.max(0, me.value.friendRequests - 1),
      };
    }

    if (before === "friends" || after === "friends") {
      friendList.refresh();
      // Whoever is no longer a friend takes compliments and testimonials along.
      testimonialsRequest.refresh();
      news.refresh();
      publicProfile.refresh().then(compliments.forget);
    }

    // Blocking hides what the person wrote, and unblocking brings it back.
    if (before === "blocked" || after === "blocked") {
      scrapbook.refresh();
    }
  },
});

const compliments = useCompliments({
  slug: slug ?? "",
  received: () => profile.value?.compliments,
  given: () => friendship.data.value?.compliments,
  friends: () => friendship.relation.value === "friends",
});

const news = useProfileNews({
  key: `profile-news-${slug ?? "none"}`,
  slug: slug ?? "",
  enabled: () => Boolean(me.value && profile.value),
});

await Promise.all([friendship.ready, news.ready]);

async function postScrap(message: string, done: (posted: boolean) => void) {
  done(await scrapbook.post(message));
}

useHead(() => {
  if (status.value === "reserved") {
    return { title: `${t("profilePage.reservedTitle")} | Gitkut` };
  }

  if (!profile.value) {
    return { title: `/${slug} | Gitkut` };
  }

  const displayName =
    profile.value.profile.displayName ||
    profile.value.user.name ||
    profile.value.user.username;

  return { title: `${displayName} (@${profile.value.user.username}) | Gitkut` };
});

const share = computed(() =>
  profile.value ? profileShareMeta(profile.value, session.apiUrl) : null,
);

// Left undefined, a tag keeps what every other page has.
useSeoMeta({
  description: () => share.value?.description,
  ogType: () => (share.value ? "profile" : undefined),
  ogTitle: () => share.value?.title,
  ogDescription: () => share.value?.description,
  ogUrl: () => share.value?.url,
  ogLocale: () => share.value?.ogLocale,
  ogImage: () => share.value?.image,
  ogImageAlt: () => share.value?.imageAlt,
});
</script>

<template>
  <GitkutProfilePageSkeleton v-if="loading" :me="me" @login="signIn" />

  <PublicProfilePage
    v-else-if="profile"
    :profile="profile.profile"
    :user="profile.user"
    :repos="profile.repos"
    :scraps="scraps?.scraps ?? []"
    :total-scraps="scraps?.total"
    :scraps-failed="scrapsFailed"
    :featured-repos="profile.featuredRepos"
    :repo-stats="profile.repoStats"
    :readme="readmeRequest.data.value?.readme"
    :readme-missing="readmeRequest.data.value?.missing && me?.showReadme !== false"
    :me="me"
    :scrap-actions="scrapbook.actions"
    :posting="posting"
    :post-error="postError"
    :reported="scrapbook.reported.value"
    :friends="friends ?? null"
    :friends-failed="friendsFailed"
    :friendship="friendship.control.value"
    :friendship-failure="friendship.failure.value"
    :in-common="friendship.inCommon.value"
    :news="news.data.value"
    :news-actions="news.actions"
    :compliments="compliments.received.value"
    :testimonials="testimonialsRequest.data.value ?? null"
    :compliments-control="compliments.control.value"
    :loading="signingOut"
    @login="signIn"
    @logout="signOut"
    @post-scrap="postScrap"
  />

  <GitkutNotice
    v-else
    :me="me"
    :alert="status === 'error'"
    :missing="status !== 'error'"
    :eyebrow="t('profilePage.eyebrow')"
    :title="status === 'error' ? t('profilePage.error') : t('profilePage.notFound')"
    :body="
      status === 'error'
        ? t('profilePage.error.body')
        : status === 'reserved'
          ? t('profilePage.notFound.reserved')
          : t('profilePage.notFound.missing', { slug: slug ?? '' })
    "
    @login="signIn"
    @logout="signOut"
  >
    <RetroButton v-if="!me && status !== 'error'" @click="signIn">
      <LogIn class="h-4 w-4" />
      {{ t("nav.signInWithGitHub") }}
    </RetroButton>
  </GitkutNotice>
</template>
