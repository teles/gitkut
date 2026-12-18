<script setup lang="ts">
import { LogIn } from "lucide-vue-next";
import GitkutNotice from "../../components/gitkut/GitkutNotice.vue";
import GitkutProfilePageSkeleton from "../../components/gitkut/GitkutProfilePageSkeleton.vue";
import PublicProfilePage from "../../components/gitkut/PublicProfilePage.vue";
import RetroButton from "../../components/retro/RetroButton.vue";
import { useGitkutI18n } from "../../i18n";
import { gitkutBadgesFixture } from "../../mocks/fixtures/badges";
import { gitkutCommunitiesFixture } from "../../mocks/fixtures/communities";

// The profile shows the latest few scraps; the scrapbook page has them all.
const PROFILE_SCRAPS = 5;

const { t } = useGitkutI18n();
const session = useGitkutSession();
const publicProfile = usePublicProfile();
const scrapbook = useScrapbook({
  key: `profile-scraps-${publicProfile.slug ?? "none"}`,
  slug: publicProfile.slug ?? "",
  limit: PROFILE_SCRAPS,
});

await Promise.all([session.ready, publicProfile.ready, scrapbook.ready]);

const { me, signingOut, signIn, signOut } = session;
const { profile, status, loading, slug } = publicProfile;
const { data: scraps, failed: scrapsFailed, posting, postError } = scrapbook;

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
    :communities="gitkutCommunitiesFixture"
    :badges="gitkutBadgesFixture"
    :me="me"
    :scrap-actions="scrapbook.actions"
    :posting="posting"
    :post-error="postError"
    :loading="signingOut"
    @login="signIn"
    @logout="signOut"
    @post-scrap="postScrap"
  />

  <GitkutNotice
    v-else
    :me="me"
    :alert="status === 'error'"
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
    <RetroButton v-if="!me" @click="signIn">
      <LogIn class="h-4 w-4" />
      {{ t("nav.signInWithGitHub") }}
    </RetroButton>
  </GitkutNotice>
</template>
