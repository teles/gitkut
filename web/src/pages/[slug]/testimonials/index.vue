<script setup lang="ts">
import GitkutNotice from "../../../components/gitkut/GitkutNotice.vue";
import GitkutProfilePageSkeleton from "../../../components/gitkut/GitkutProfilePageSkeleton.vue";
import ProfileTestimonialsPage from "../../../components/gitkut/ProfileTestimonialsPage.vue";
import { useGitkutI18n } from "../../../i18n";
import { getTestimonials, reportTestimonial } from "../../../services/gitkutApi";
import type { GitkutTestimonial, ReportReason } from "../../../types/gitkut";
import { getDisplayName } from "../../../utils/gitkutDisplay";
import { lastPageInstead, pageFromQuery } from "../../../utils/scraps";
import { testimonialErrorKey, testimonialsPath } from "../../../utils/testimonials";

const { t } = useGitkutI18n();
const route = useRoute();
const page = computed(() => pageFromQuery(route.query.page));
const session = useGitkutSession();
const publicProfile = usePublicProfile();
const { me, signingOut, signIn, signOut } = session;
const { profile, status, loading, slug } = publicProfile;
const headers = useRequestHeaders(["cookie"]);
const request = useAsyncData(
  `testimonials-${slug ?? "none"}`,
  () =>
    slug
      ? getTestimonials(slug, {
          apiUrl: session.apiUrl,
          headers,
          page: page.value,
        }).catch(() => null)
      : Promise.resolve(null),
  { watch: [page] },
);

await Promise.all([session.ready, publicProfile.ready, request]);

// An address past the last page goes to the last page that exists.
async function leavePageWithNothing() {
  const lastPage = lastPageInstead(page.value, request.data.value);

  if (slug && lastPage) {
    await navigateTo(testimonialsPath(slug, lastPage), { replace: true });
  }
}

await leavePageWithNothing();

const mine = computed(
  () => me.value?.username.toLowerCase() === profile.value?.user.username.toLowerCase(),
);
const friendship = useFriendship({
  key: `friendship-${slug ?? "none"}`,
  slug: slug ?? "",
  username: () => profile.value?.user.username ?? "",
  enabled: Boolean(me.value && profile.value && !mine.value),
});

await friendship.ready;

const name = computed(
  () =>
    profile.value?.profile.displayName ||
    (profile.value ? getDisplayName(profile.value.user) : ""),
);
const reported = ref(false);

async function report(testimonial: GitkutTestimonial, reason: ReportReason) {
  try {
    await reportTestimonial(testimonial.id, reason, session.apiUrl);
  } catch (cause) {
    return t(testimonialErrorKey(cause));
  }

  reported.value = true;
  await request.refresh();
  // Reporting the only one of a later page can leave it empty: step back.
  await leavePageWithNothing();

  return "";
}

useHead(() => ({
  title: `${name.value ? t("testimonials.of", { name: name.value }) : t("testimonials.title")} | Gitkut`,
}));
</script>

<template>
  <GitkutProfilePageSkeleton v-if="loading" :me="me" @login="signIn" />

  <ProfileTestimonialsPage
    v-else-if="profile && slug"
    :name="name"
    :slug="slug"
    :testimonials="request.data.value ?? null"
    :me="me"
    :mine="mine"
    :can-write="friendship.relation.value === 'friends'"
    :report="report"
    :reported="reported"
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
  />
</template>
