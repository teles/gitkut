<script setup lang="ts">
import BlogPage from "../../components/gitkut/BlogPage.vue";
import { useGitkutI18n } from "../../i18n";
import {
  blogFeedPath,
  blogPath,
  blogSearchLinks,
  isBlogSubject,
} from "../../utils/blog";
import { SITE_URL } from "../../utils/share";

const { t } = useGitkutI18n();
const route = useRoute();
const locale = useBlogLocale();
const { me, ready, signingOut, signIn, signOut } = useGitkutSession();
const { data: posts, error } = useFetch("/api/blog", { query: { lang: locale } });
const subject = computed(() =>
  isBlogSubject(route.query.subject) ? route.query.subject : null,
);

await ready;

useHead(() => ({
  title: `${t("blog.title")} | Gitkut`,
  link: [
    ...blogSearchLinks(blogPath, locale.value),
    {
      rel: "alternate",
      type: "application/rss+xml",
      title: t("blog.title"),
      href: blogFeedPath(locale.value),
    },
  ],
}));
useSeoMeta({
  description: () => t("blog.lead"),
  ogTitle: () => t("blog.title"),
  ogDescription: () => t("blog.lead"),
  ogUrl: () => `${SITE_URL}${blogPath(locale.value)}`,
});
</script>

<template>
  <BlogPage
    :posts="posts ?? []"
    :subject="subject"
    :failed="Boolean(error)"
    :me="me"
    :loading="signingOut"
    @login="signIn"
    @logout="signOut"
  />
</template>
