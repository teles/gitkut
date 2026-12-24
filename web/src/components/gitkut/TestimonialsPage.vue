<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import type {
  GitkutMe,
  GitkutOwnTestimonials,
  TestimonialActions,
} from "../../types/gitkut";
import RetroCard from "../retro/RetroCard.vue";
import GitkutFooter from "./GitkutFooter.vue";
import GitkutTopbar from "./GitkutTopbar.vue";
import TestimonialItem from "./TestimonialItem.vue";

// Where someone answers the testimonials they got.
withDefaults(
  defineProps<{
    me: GitkutMe;
    /** Null when they could not be loaded. */
    testimonials: GitkutOwnTestimonials | null;
    actions: Required<TestimonialActions>;
    /** One was reported on this visit. */
    reported?: boolean;
    loading?: boolean;
  }>(),
  { reported: false, loading: false },
);

defineEmits<{ logout: [] }>();

const { t } = useGitkutI18n();
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar :me="me" :loading="loading" @logout="$emit('logout')" />
    <main class="mx-auto w-full max-w-3xl flex-grow space-y-4 px-4 py-5 md:px-6">
      <h1 class="text-2xl font-bold">{{ t("testimonials.yours") }}</h1>

      <p v-if="reported" class="text-sm text-gitkut-muted" role="status">
        {{ t("testimonials.reported") }}
      </p>
      <RetroCard v-if="!testimonials">
        <p class="text-sm" role="alert">{{ t("testimonials.loadError") }}</p>
      </RetroCard>

      <template v-else>
        <RetroCard
          :title="t('testimonials.waiting', { count: testimonials.waiting.length })"
        >
          <p class="mb-3 text-sm text-gitkut-muted">
            {{
              testimonials.waiting.length
                ? t("testimonials.waiting.private")
                : t("testimonials.waiting.none")
            }}
          </p>
          <div class="space-y-3">
            <TestimonialItem
              v-for="testimonial in testimonials.waiting"
              :key="testimonial.id"
              :testimonial="testimonial"
              :actions="{
                accept: actions.accept,
                decline: actions.decline,
                report: actions.report,
              }"
            />
          </div>
        </RetroCard>

        <RetroCard
          :title="t('testimonials.shown', { count: testimonials.shown.length })"
        >
          <p v-if="!testimonials.shown.length" class="text-sm text-gitkut-muted">
            {{ t("testimonials.empty") }} {{ t("testimonials.empty.owner") }}
          </p>
          <div class="space-y-3">
            <TestimonialItem
              v-for="testimonial in testimonials.shown"
              :key="testimonial.id"
              :testimonial="testimonial"
              :actions="{ decline: actions.decline, report: actions.report }"
            />
          </div>
        </RetroCard>

        <RetroCard
          :title="t('testimonials.written', { count: testimonials.written.length })"
        >
          <p v-if="!testimonials.written.length" class="text-sm text-gitkut-muted">
            {{ t("testimonials.written.none") }}
          </p>
          <div class="space-y-3">
            <TestimonialItem
              v-for="testimonial in testimonials.written"
              :key="testimonial.id"
              :testimonial="testimonial"
              written
              :actions="{ remove: actions.remove }"
            />
          </div>
        </RetroCard>
      </template>
    </main>
    <GitkutFooter />
  </div>
</template>
