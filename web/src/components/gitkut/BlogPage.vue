<script setup lang="ts">
import { Rss } from "lucide-vue-next";
import { computed } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutMe } from "../../types/gitkut";
import {
  blogPath,
  BLOG_SUBJECTS,
  blogFeedPath,
  blogSubjectPath,
  type BlogPostSummary,
  type BlogSubject,
} from "../../utils/blog";
import RetroCard from "../retro/RetroCard.vue";
import BlogPostCard from "./BlogPostCard.vue";
import EmptyNote from "./EmptyNote.vue";
import GitkutFooter from "./GitkutFooter.vue";
import GitkutTopbar from "./GitkutTopbar.vue";

const props = withDefaults(
  defineProps<{
    /** The newest first. */
    posts: BlogPostSummary[];
    /** Shows only this one. */
    subject?: BlogSubject | null;
    failed?: boolean;
    me?: GitkutMe | null;
    loading?: boolean;
  }>(),
  { subject: null, failed: false, me: null, loading: false },
);

defineEmits<{ login: []; logout: [] }>();

const { t, locale } = useGitkutI18n();
const shown = computed(() =>
  props.subject
    ? props.posts.filter(({ subject }) => subject === props.subject)
    : props.posts,
);
const linkClass = "gitkut-focus rounded text-gitkut-primary hover:underline";
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar
      :me="me"
      :loading="loading"
      @login="$emit('login')"
      @logout="$emit('logout')"
    />

    <main class="mx-auto w-full max-w-gitkut flex-grow px-4 py-8 md:px-6">
      <h1 class="text-3xl font-bold">
        {{ t("blog.title") }}
      </h1>
      <p class="mt-2 leading-7 text-gitkut-muted">{{ t("blog.lead") }}</p>

      <div class="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section class="space-y-4 lg:col-span-8">
          <p v-if="failed" class="gitkut-card-frame p-4 text-gitkut-muted" role="alert">
            {{ t("blog.error") }}
          </p>
          <EmptyNote v-else-if="!shown.length" icon="comments">
            {{ t("blog.empty") }}
          </EmptyNote>
          <BlogPostCard
            v-for="(post, index) in shown"
            :key="post.slug"
            :post="post"
            :featured="index === 0"
          />
        </section>

        <aside class="space-y-4 lg:col-span-4">
          <RetroCard :title="t('blog.about')">
            <p class="text-sm leading-6">{{ t("blog.about.body") }}</p>
            <p class="mt-1 text-sm leading-6 text-gitkut-muted">{{ t("slogan") }}</p>
          </RetroCard>
          <RetroCard :title="t('blog.subjects')">
            <ul class="space-y-2 text-sm font-bold">
              <li>
                <a
                  :class="[linkClass, { underline: !subject }]"
                  :href="blogPath(locale)"
                  :aria-current="subject ? undefined : 'true'"
                  >{{ t("blog.subject.all") }}</a
                >
              </li>
              <li v-for="option in BLOG_SUBJECTS" :key="option">
                <a
                  :class="[linkClass, { underline: option === subject }]"
                  :href="blogSubjectPath(option, locale)"
                  :aria-current="option === subject ? 'true' : undefined"
                  >{{ t(`blog.subject.${option}`) }}</a
                >
              </li>
            </ul>
          </RetroCard>
          <RetroCard :title="t('blog.follow')">
            <ul class="space-y-2 text-sm font-bold">
              <li>
                <a
                  :class="[linkClass, 'inline-flex items-center gap-1.5']"
                  :href="blogFeedPath(locale)"
                >
                  <Rss class="h-4 w-4" />
                  RSS
                </a>
              </li>
              <li>
                <a
                  :class="linkClass"
                  href="https://github.com/teles/gitkut"
                  target="_blank"
                  rel="noreferrer"
                  >{{ t("blog.code") }}</a
                >
              </li>
            </ul>
          </RetroCard>
        </aside>
      </div>
    </main>
    <GitkutFooter />
  </div>
</template>
