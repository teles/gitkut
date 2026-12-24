<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import { blogPostPath, type BlogPostSummary } from "../../utils/blog";
import BlogPostMeta from "./BlogPostMeta.vue";

// The latest post opens the page with its picture; the others are smaller.
defineProps<{ post: BlogPostSummary; featured?: boolean }>();

const { t, locale } = useGitkutI18n();
</script>

<template>
  <article class="gitkut-card-frame p-4" :class="{ 'md:p-6': featured }">
    <BlogPostMeta :post="post" />
    <h2
      class="mt-2 break-words font-bold text-gitkut-ink"
      :class="featured ? 'text-2xl leading-8' : 'text-lg leading-6'"
    >
      <a
        class="gitkut-focus rounded hover:underline"
        :href="blogPostPath(post.slug, locale)"
      >
        {{ post.title }}
      </a>
    </h2>
    <p class="mt-1 leading-7 text-gitkut-muted">{{ post.summary }}</p>
    <template v-if="featured">
      <div
        v-if="post.cover"
        class="mt-4 rounded-lg border border-gitkut-line bg-white p-4"
      >
        <img
          class="h-auto max-h-40 max-w-full"
          :src="post.cover.src"
          :alt="post.cover.alt"
        />
      </div>
      <p class="mt-4">
        <a
          class="gitkut-focus rounded font-bold text-gitkut-primary hover:underline"
          :href="blogPostPath(post.slug, locale)"
        >
          {{ t("blog.read") }}
        </a>
      </p>
    </template>
  </article>
</template>
