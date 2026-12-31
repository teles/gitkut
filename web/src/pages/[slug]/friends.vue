<script setup lang="ts">
import { LogIn } from "lucide-vue-next";
import GitkutNotice from "../../components/gitkut/GitkutNotice.vue";
import GitkutProfilePageSkeleton from "../../components/gitkut/GitkutProfilePageSkeleton.vue";
import ProfileFriendsPage from "../../components/gitkut/ProfileFriendsPage.vue";
import RetroButton from "../../components/retro/RetroButton.vue";
import { useGitkutI18n } from "../../i18n";
import { pageFromQuery } from "../../utils/scraps";

const { t } = useGitkutI18n();
const route = useRoute();
const page = computed(() => pageFromQuery(route.query.page));

const session = useGitkutSession();
const publicProfile = usePublicProfile();
const friendList = useFriendList({
  key: `friends-${publicProfile.slug ?? "none"}`,
  slug: publicProfile.slug ?? "",
  page,
});

await Promise.all([session.ready, publicProfile.ready, friendList.ready]);

const { me, signingOut, signIn, signOut } = session;
const { profile, status, loading, slug } = publicProfile;
const { data: friends } = friendList;

useHead(() => {
  if (!profile.value) {
    return { title: `/${slug ?? publicProfile.rawSlug} | Gitkut` };
  }

  const name =
    profile.value.profile.displayName ||
    profile.value.user.name ||
    profile.value.user.username;

  return { title: `${t("friends.ofPerson", { name })} | Gitkut` };
});
</script>

<template>
  <GitkutProfilePageSkeleton v-if="loading" :me="me" @login="signIn" />

  <ProfileFriendsPage
    v-else-if="profile"
    :user="profile.user"
    :profile="profile.profile"
    :friends="friends ?? null"
    :me="me"
    :loading="signingOut"
    @login="signIn"
    @logout="signOut"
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
