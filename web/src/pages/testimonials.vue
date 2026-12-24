<script setup lang="ts">
import GitkutProfilePageSkeleton from "../components/gitkut/GitkutProfilePageSkeleton.vue";
import TestimonialsPage from "../components/gitkut/TestimonialsPage.vue";
import { useGitkutI18n } from "../i18n";
import {
  acceptTestimonial,
  declineTestimonial,
  deleteTestimonial,
  getOwnTestimonials,
  reportTestimonial,
} from "../services/gitkutApi";
import type { TestimonialActions } from "../types/gitkut";
import { testimonialErrorKey } from "../utils/testimonials";

const { t } = useGitkutI18n();
const session = useGitkutSession();
const { me, error: sessionError, signingOut, signOut } = session;

await session.ready;

if (!me.value && !sessionError.value) {
  await navigateTo("/", { replace: true });
}

const headers = useRequestHeaders(["cookie"]);
const request = useAsyncData("own-testimonials", () =>
  me.value
    ? getOwnTestimonials({ apiUrl: session.apiUrl, headers }).catch(() => null)
    : Promise.resolve(null),
);

await request;

const reported = ref(false);

// Whatever happened, the list is read again: a text refused because it changed
// has to be shown before it can be accepted.
async function act(change: Promise<void>): Promise<string> {
  let error = "";

  try {
    await change;
  } catch (cause) {
    error = t(testimonialErrorKey(cause));
  }

  await request.refresh();

  if (me.value && request.data.value) {
    me.value = { ...me.value, newTestimonials: request.data.value.waiting.length };
  }

  return error;
}

const actions: Required<TestimonialActions> = {
  accept: (testimonial) => act(acceptTestimonial(testimonial, session.apiUrl)),
  decline: ({ id }) => act(declineTestimonial(id, session.apiUrl)),
  remove: ({ id }) => act(deleteTestimonial(id, session.apiUrl)),
  async report({ id }, reason) {
    const error = await act(reportTestimonial(id, reason, session.apiUrl));

    reported.value ||= !error;

    return error;
  },
};

useHead(() => ({ title: `${t("testimonials.yours")} | Gitkut` }));
</script>

<template>
  <GitkutProfilePageSkeleton v-if="!me" />
  <TestimonialsPage
    v-else
    :me="me"
    :testimonials="request.data.value ?? null"
    :actions="actions"
    :reported="reported"
    :loading="signingOut"
    @logout="signOut"
  />
</template>
