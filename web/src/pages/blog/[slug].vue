<script setup lang="ts">
import BlogPostPage from "../../components/gitkut/BlogPostPage.vue";
import GitkutNotice from "../../components/gitkut/GitkutNotice.vue";
import { useGitkutI18n } from "../../i18n";
import { blogFeedPath, blogPostPath } from "../../utils/blog";
import { SITE_URL } from "../../utils/share";

const { t } = useGitkutI18n();
const route = useRoute();
const event = useRequestEvent();
const locale = useBlogLocale();
const { me, ready, signingOut, signIn, signOut } = useGitkutSession();
const slug = String(route.params.slug);
const request = useFetch(() => `/api/blog/${encodeURIComponent(slug)}`, {
  query: { lang: locale },
});
const { data: post, error } = request;

await Promise.all([ready, request]);

const missing = computed(() => error.value?.statusCode === 404);

if (event && error.value) {
  setResponseStatus(event, missing.value ? 404 : 503);
}

useHead(() => ({
  title: `${post.value?.title ?? t("blog.title")} | Gitkut`,
  link: [
    {
      rel: "alternate",
      type: "application/rss+xml",
      title: t("blog.title"),
      href: blogFeedPath(locale.value),
    },
  ],
}));
// Left undefined, a tag keeps what every other page has.
useSeoMeta({
  description: () => post.value?.summary,
  ogType: () => (post.value ? "article" : undefined),
  ogTitle: () => post.value?.title,
  ogDescription: () => post.value?.summary,
  ogUrl: () =>
    post.value ? `${SITE_URL}${blogPostPath(slug, locale.value)}` : undefined,
  ogLocale: () => (locale.value === "pt-BR" ? "pt_BR" : "en_US"),
});
</script>

<template>
  <BlogPostPage
    v-if="post"
    :post="post"
    :me="me"
    :loading="signingOut"
    @login="signIn"
    @logout="signOut"
  />
  <GitkutNotice
    v-else
    :me="me"
    :alert="!missing"
    eyebrow="Blog"
    :title="missing ? t('blog.missing') : t('blog.error')"
    :body="missing ? t('blog.missing.body') : ''"
    @login="signIn"
    @logout="signOut"
  />
</template>
