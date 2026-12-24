<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import type { GitkutTestimonialPage } from "../../types/gitkut";
import {
  TESTIMONIALS_PATH,
  testimonialsPath,
  writeTestimonialPath,
} from "../../utils/testimonials";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";
import EmptyNote from "./EmptyNote.vue";
import SilkIcon from "./SilkIcon.vue";
import TestimonialItem from "./TestimonialItem.vue";

// What friends wrote about the owner of a page, the last few.
defineProps<{
  /** Null when they could not be loaded. */
  testimonials: GitkutTestimonialPage | null;
  slug: string;
  mine?: boolean;
  /** The viewer is a friend. */
  canWrite?: boolean;
}>();

const { t } = useGitkutI18n();
</script>

<template>
  <RetroCard :title="t('testimonials.title')">
    <template #icon><SilkIcon name="heart" /></template>
    <template v-if="mine || testimonials?.total" #actions>
      <a
        class="text-xs font-bold text-gitkut-primary hover:underline"
        :href="mine ? TESTIMONIALS_PATH : testimonialsPath(slug)"
      >
        {{
          mine
            ? t("testimonials.manage")
            : t("scraps.viewAll", { count: testimonials?.total ?? 0 })
        }}
      </a>
    </template>

    <p v-if="!testimonials" class="text-sm text-gitkut-muted" role="alert">
      {{ t("testimonials.loadError") }}
    </p>
    <div v-else-if="testimonials.testimonials.length" class="space-y-3">
      <TestimonialItem
        v-for="testimonial in testimonials.testimonials"
        :key="testimonial.id"
        :testimonial="testimonial"
        :read-all-path="testimonialsPath(slug)"
      />
    </div>
    <EmptyNote v-else icon="comments">
      <p>{{ t("testimonials.empty") }}</p>
      <p v-if="mine" class="mt-1">{{ t("testimonials.empty.owner") }}</p>
    </EmptyNote>

    <div v-if="canWrite" class="mt-4">
      <RetroButton :href="writeTestimonialPath(slug)" variant="secondary" block>
        {{ t("testimonials.write") }}
      </RetroButton>
    </div>
  </RetroCard>
</template>
