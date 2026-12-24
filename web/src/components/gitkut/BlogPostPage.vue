<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import type { GitkutMe } from "../../types/gitkut";
import {
  BLOG_PATH,
  blogPostPath,
  blogSubjectPath,
  type BlogPost,
} from "../../utils/blog";
import { scrapbookPath } from "../../utils/scraps";
import RetroAvatar from "../retro/RetroAvatar.vue";
import BlogPostMeta from "./BlogPostMeta.vue";
import CopyLinkButton from "./CopyLinkButton.vue";
import GitkutFooter from "./GitkutFooter.vue";
import GitkutTopbar from "./GitkutTopbar.vue";

withDefaults(
  defineProps<{ post: BlogPost; me?: GitkutMe | null; loading?: boolean }>(),
  { me: null, loading: false },
);

defineEmits<{ login: []; logout: [] }>();

const { t, locale } = useGitkutI18n();
// Everything here is written by whoever makes Gitkut.
const author = {
  name: "Teles",
  slug: "teles",
  avatarUrl: "https://avatars.githubusercontent.com/u/762639?v=4",
};
const linkClass = "gitkut-focus rounded font-bold text-gitkut-primary hover:underline";
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar
      :me="me"
      :loading="loading"
      @login="$emit('login')"
      @logout="$emit('logout')"
    />

    <main class="mx-auto w-full max-w-3xl flex-grow px-4 py-6 md:px-6">
      <nav class="text-sm text-gitkut-muted" :aria-label="t('blog.breadcrumb')">
        <a :class="linkClass" :href="BLOG_PATH">Blog</a>
        <span aria-hidden="true"> / </span>
        <a :class="linkClass" :href="blogSubjectPath(post.subject)">{{
          t(`blog.subject.${post.subject}`)
        }}</a>
      </nav>

      <article class="gitkut-card-frame mt-3 p-5 md:p-8">
        <BlogPostMeta :post="post" />
        <h1 class="mt-2 break-words text-3xl font-bold leading-10">{{ post.title }}</h1>
        <div
          class="mt-4 flex items-center gap-3 border-b border-gitkut-lineSoft pb-5 text-sm"
        >
          <RetroAvatar :src="author.avatarUrl" alt="" :name="author.name" size="sm" />
          <p>
            <a :class="linkClass" :href="`/${author.slug}`">{{ author.name }}</a><br />
            <span class="text-gitkut-muted">{{ t("blog.author") }}</span>
          </p>
        </div>

        <!-- Written in this repository and rendered by our server. -->
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div class="blog-body mt-5" v-html="post.html" />

        <div
          class="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-gitkut-lineSoft pt-5 text-sm"
        >
          <CopyLinkButton :path="blogPostPath(post.slug, locale)" />
          <a :class="linkClass" :href="scrapbookPath(author.slug)">
            {{ t("blog.scrap", { name: author.name }) }}
          </a>
        </div>
      </article>

      <nav
        v-if="post.older || post.newer"
        class="mt-4 grid gap-4 md:grid-cols-2"
        :aria-label="t('blog.others')"
      >
        <template v-for="side in ['older', 'newer'] as const" :key="side">
          <a
            v-if="post[side]"
            class="gitkut-card-frame gitkut-focus block p-4 hover:underline"
            :class="{ 'md:col-start-2 md:text-right': side === 'newer' }"
            :href="blogPostPath(post[side].slug)"
          >
            <span
              class="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-gitkut-muted"
              >{{ t(`blog.${side}`) }}</span
            >
            <span class="mt-1 block font-bold text-gitkut-primary">{{
              post[side].title
            }}</span>
          </a>
        </template>
      </nav>
    </main>
    <GitkutFooter />
  </div>
</template>

<style scoped>
.blog-body {
  @apply break-words leading-7;
}
.blog-body :deep(> :first-child) {
  @apply mt-0;
}
.blog-body :deep(p) {
  @apply my-4;
}
.blog-body :deep(h2) {
  @apply mb-2 mt-8 text-xl font-bold;
}
.blog-body :deep(h3) {
  @apply mb-2 mt-6 text-lg font-bold;
}
.blog-body :deep(ul) {
  @apply my-4 list-disc space-y-2 pl-6;
}
.blog-body :deep(ol) {
  @apply my-4 list-decimal space-y-2 pl-6;
}
.blog-body :deep(a) {
  @apply rounded text-gitkut-primary underline;
}
.blog-body :deep(code) {
  @apply rounded bg-gitkut-cardSoft px-1 font-mono text-sm;
}
.blog-body :deep(pre) {
  @apply my-4 overflow-x-auto rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-3;
}
.blog-body :deep(img) {
  @apply mx-auto h-auto w-auto max-w-full;
  max-height: 26rem;
}
.blog-body :deep(em) {
  @apply italic;
}
/* The line in italics right after a picture is its caption. */
.blog-body :deep(p:has(> img) + p > em:only-child) {
  @apply -mt-2 block text-center text-sm leading-5 text-gitkut-muted;
}
/* A quote is a note: the yellow of the mood and the fortune. */
.blog-body :deep(blockquote) {
  @apply my-5 rounded-lg border border-gitkut-yellowLine bg-gitkut-yellow px-4 py-1 text-[#554245] shadow-inset;
}
.blog-body :deep(blockquote p) {
  @apply my-2;
}
</style>
