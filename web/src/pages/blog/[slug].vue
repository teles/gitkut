<script setup lang="ts">
import BlogPostPage from "../../components/gitkut/BlogPostPage.vue";
import GitkutNotice from "../../components/gitkut/GitkutNotice.vue";
import { useGitkutI18n } from "../../i18n";
import {
  BLOG_AUTHOR,
  blogFeedPath,
  blogPostingJson,
  blogPostPath,
  blogSearchLinks,
} from "../../utils/blog";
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

const image = computed(() => `${SITE_URL}${post.value?.image ?? "/og.png?v=2"}`);

useHead(() => ({
  title: `${post.value?.title ?? t("blog.title")} | Gitkut`,
  link: [
    ...(post.value
      ? blogSearchLinks((language) => blogPostPath(slug, language), locale.value)
      : []),
    {
      rel: "alternate",
      type: "application/rss+xml",
      title: t("blog.title"),
      href: blogFeedPath(locale.value),
    },
  ],
  script: post.value
    ? [
        {
          type: "application/ld+json",
          innerHTML: blogPostingJson(post.value, {
            locale: locale.value,
            image: image.value,
            author: {
              name: BLOG_AUTHOR.name,
              url: `${SITE_URL}/${BLOG_AUTHOR.slug}`,
            },
          }),
        },
      ]
    : [],
}));
// Left undefined, a tag keeps what every other page has.
useSeoMeta({
  description: () => post.value?.summary,
  ogType: () => (post.value ? "article" : undefined),
  ogTitle: () => post.value?.title,
  ogDescription: () => post.value?.summary,
  ogImage: () => (post.value ? image.value : undefined),
  articlePublishedTime: () => post.value?.date,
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
    :missing="missing"
    eyebrow="Blog"
    :title="missing ? t('blog.missing') : t('blog.error')"
    :body="missing ? t('blog.missing.body') : ''"
    @login="signIn"
    @logout="signOut"
  />
</template>
