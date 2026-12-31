<script setup lang="ts">
import { LogIn, RotateCcw } from "lucide-vue-next";
import GitkutNotice from "../../../components/gitkut/GitkutNotice.vue";
import WriteTestimonialPage from "../../../components/gitkut/WriteTestimonialPage.vue";
import RetroButton from "../../../components/retro/RetroButton.vue";
import { useGitkutI18n } from "../../../i18n";
import { getTestimonialDraft, writeTestimonial } from "../../../services/gitkutApi";
import { getDisplayName } from "../../../utils/gitkutDisplay";
import { testimonialErrorKey, TESTIMONIALS_PATH } from "../../../utils/testimonials";

const { t } = useGitkutI18n();
const session = useGitkutSession();
const publicProfile = usePublicProfile();
const { me, signingOut, signIn, signOut } = session;
const { profile, status, slug } = publicProfile;

await Promise.all([session.ready, publicProfile.ready]);

const mine =
  Boolean(me.value) &&
  me.value?.username.toLowerCase() === profile.value?.user.username.toLowerCase();

// Nobody writes one about themselves.
if (mine) {
  await navigateTo(TESTIMONIALS_PATH, { replace: true });
}

const friendship = useFriendship({
  key: `friendship-${slug ?? "none"}`,
  slug: slug ?? "",
  username: () => profile.value?.user.username ?? "",
  enabled: Boolean(me.value && profile.value && !mine),
});

await friendship.ready;

const friends = computed(() => friendship.relation.value === "friends");
const headers = useRequestHeaders(["cookie"]);
const request = useAsyncData(`testimonial-draft-${slug ?? "none"}`, () =>
  slug && friends.value
    ? getTestimonialDraft(slug, { apiUrl: session.apiUrl, headers })
    : Promise.resolve(null),
);

await request;

const name = computed(
  () =>
    profile.value?.profile.displayName ||
    (profile.value ? getDisplayName(profile.value.user) : ""),
);

async function send(message: string): Promise<string> {
  try {
    await writeTestimonial(slug ?? "", message, session.apiUrl);

    return "";
  } catch (cause) {
    return t(testimonialErrorKey(cause));
  }
}

// Not knowing if they are friends is not the same as their not being: the
// page says it could not find out, and loads again to ask.
function retry() {
  window.location.reload();
}

useHead(() => ({
  title: `${t("testimonials.write")} | Gitkut`,
  meta: [{ name: "robots", content: "noindex" }],
}));
</script>

<template>
  <WriteTestimonialPage
    v-if="me && profile && slug && friends && request.data.value"
    :me="me"
    :friend="{ name, slug }"
    :draft="request.data.value"
    :since="friendship.control.value?.since"
    :send="send"
    :loading="signingOut"
    @logout="signOut"
  />

  <GitkutNotice
    v-else-if="profile && friendship.failed.value"
    alert
    :me="me"
    :eyebrow="t('testimonials.title')"
    :title="t('friendship.loadError', { name })"
    :body="t('home.error.body')"
    @login="signIn"
    @logout="signOut"
  >
    <RetroButton @click="retry">
      <RotateCcw class="h-4 w-4" />
      {{ t("home.error.retry") }}
    </RetroButton>
  </GitkutNotice>

  <GitkutNotice
    v-else-if="profile && !request.error.value"
    :me="me"
    :eyebrow="t('testimonials.title')"
    :title="me ? t('testimonial.friendsOnly', { name }) : t('testimonial.signIn')"
    :body="t('testimonial.friendsOnly.hint')"
    @login="signIn"
    @logout="signOut"
  >
    <RetroButton v-if="me" :href="`/${slug}`">
      {{ t("testimonial.sent.back", { name }) }}
    </RetroButton>
    <RetroButton v-else @click="signIn">
      <LogIn class="h-4 w-4" />
      {{ t("nav.signInWithGitHub") }}
    </RetroButton>
  </GitkutNotice>

  <GitkutNotice
    v-else
    :me="me"
    :alert="status === 'error' || status === 'ok'"
    :missing="status !== 'error' && status !== 'ok'"
    :eyebrow="t('profilePage.eyebrow')"
    :title="
      status === 'error' || status === 'ok'
        ? t('profilePage.error')
        : t('profilePage.notFound')
    "
    :body="
      status === 'error' || status === 'ok'
        ? t('profilePage.error.body')
        : status === 'reserved'
          ? t('profilePage.notFound.reserved')
          : t('profilePage.notFound.missing', { slug: slug ?? '' })
    "
    @login="signIn"
    @logout="signOut"
  />
</template>
