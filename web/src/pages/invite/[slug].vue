<script setup lang="ts">
import GitkutNotice from "../../components/gitkut/GitkutNotice.vue";
import InvitePage from "../../components/gitkut/InvitePage.vue";
import { useGitkutI18n } from "../../i18n";
import { getGitHubLoginUrl } from "../../services/gitkutApi";
import { inviteShareMeta } from "../../utils/share";

const { t } = useGitkutI18n();
const session = useGitkutSession();
const publicProfile = usePublicProfile();

await Promise.all([session.ready, publicProfile.ready]);

const { me, signingOut, signIn, signOut } = session;
const { profile, status, slug } = publicProfile;

const friendship = useFriendship({
  key: `invite-friendship-${slug ?? "none"}`,
  slug: slug ?? "",
  username: () => profile.value?.user.username ?? "",
  enabled: Boolean(
    me.value &&
    profile.value &&
    me.value.username.toLowerCase() !== profile.value.user.username.toLowerCase(),
  ),
});

await friendship.ready;

function accept() {
  window.location.href = getGitHubLoginUrl(session.apiUrl, slug ?? undefined);
}

const share = computed(() =>
  profile.value ? inviteShareMeta(profile.value, session.apiUrl) : null,
);
const title = computed(() =>
  profile.value
    ? t("invitePage.title", {
        name:
          profile.value.profile.displayName ||
          profile.value.user.name ||
          profile.value.user.username,
      })
    : t("profilePage.notFound"),
);

useHead(() => ({ title: `${title.value} | Gitkut` }));
// The app that shows the link does not say who reads it, so this is in the
// language of whoever invites, unlike the page.
useSeoMeta({
  robots: "noindex",
  description: () => share.value?.description,
  ogTitle: () => share.value?.title,
  ogDescription: () => share.value?.description,
  ogUrl: () => share.value?.url,
  ogLocale: () => share.value?.ogLocale,
  ogImage: () => share.value?.image,
  ogImageAlt: () => share.value?.imageAlt,
});
</script>

<template>
  <InvitePage
    v-if="profile"
    :user="profile.user"
    :profile="profile.profile"
    :me="me"
    :friendship="friendship.control.value"
    :friendship-failure="friendship.failure.value"
    :loading="signingOut"
    @accept="accept"
    @login="accept"
    @logout="signOut"
  />

  <GitkutNotice
    v-else
    :me="me"
    :alert="status === 'error'"
    :missing="status !== 'error'"
    :eyebrow="t('profilePage.eyebrow')"
    :title="status === 'error' ? t('profilePage.error') : t('profilePage.notFound')"
    :body="status === 'error' ? t('profilePage.error.body') : t('invitePage.notFound')"
    @login="signIn"
    @logout="signOut"
  />
</template>
