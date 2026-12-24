<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import type {
  GitkutMe,
  GitkutTestimonialPage,
  TestimonialActions,
} from "../../types/gitkut";
import {
  TESTIMONIALS_PATH,
  testimonialsPath,
  writeTestimonialPath,
} from "../../utils/testimonials";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";
import GitkutFooter from "./GitkutFooter.vue";
import GitkutTopbar from "./GitkutTopbar.vue";
import ScrapPagination from "./ScrapPagination.vue";
import TestimonialItem from "./TestimonialItem.vue";

// Every testimonial on someone's page.
const props = withDefaults(
  defineProps<{
    name: string;
    slug: string;
    testimonials: GitkutTestimonialPage | null;
    me?: GitkutMe | null;
    mine?: boolean;
    canWrite?: boolean;
    report?: TestimonialActions["report"];
    reported?: boolean;
    loading?: boolean;
  }>(),
  {
    me: null,
    mine: false,
    canWrite: false,
    report: undefined,
    reported: false,
    loading: false,
  },
);

defineEmits<{ login: []; logout: [] }>();

const { t } = useGitkutI18n();

function actionsFor(username: string): TestimonialActions {
  const own = props.me?.username.toLowerCase() === username.toLowerCase();

  return props.me && props.report && !own ? { report: props.report } : {};
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar
      :me="me"
      :loading="loading"
      @login="$emit('login')"
      @logout="$emit('logout')"
    />
    <main class="mx-auto w-full max-w-3xl flex-grow space-y-4 px-4 py-5 md:px-6">
      <a
        class="text-sm font-bold text-gitkut-primary hover:underline"
        :href="`/${slug}`"
      >
        ← {{ name }}
      </a>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-2xl font-bold">{{ t("testimonials.of", { name }) }}</h1>
        <RetroButton v-if="mine" size="sm" variant="ghost" :href="TESTIMONIALS_PATH">
          {{ t("testimonials.manage") }}
        </RetroButton>
        <RetroButton v-else-if="canWrite" size="sm" :href="writeTestimonialPath(slug)">
          {{ t("testimonials.write") }}
        </RetroButton>
      </div>
      <p v-if="reported" class="text-sm text-gitkut-muted" role="status">
        {{ t("testimonials.reported") }}
      </p>
      <RetroCard>
        <p v-if="!testimonials" class="text-sm" role="alert">
          {{ t("testimonials.loadError") }}
        </p>
        <p v-else-if="!testimonials.total" class="text-sm text-gitkut-muted">
          {{ t("testimonials.empty") }}
        </p>
        <div v-else class="space-y-3">
          <TestimonialItem
            v-for="testimonial in testimonials.testimonials"
            :key="testimonial.id"
            :testimonial="testimonial"
            :actions="actionsFor(testimonial.person.username)"
          />
          <!-- Also on a page past the last one, where it is the way back. -->
          <ScrapPagination
            :slug="slug"
            :page="testimonials.page"
            :page-size="testimonials.pageSize"
            :total="testimonials.total"
            :path-for="testimonialsPath"
          />
        </div>
      </RetroCard>
    </main>
    <GitkutFooter />
  </div>
</template>
