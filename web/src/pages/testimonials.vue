<script setup lang="ts">
import { RotateCcw } from "lucide-vue-next";
import GitkutNotice from "../components/gitkut/GitkutNotice.vue";
import GitkutProfilePageSkeleton from "../components/gitkut/GitkutProfilePageSkeleton.vue";
import TestimonialsPage from "../components/gitkut/TestimonialsPage.vue";
import RetroButton from "../components/retro/RetroButton.vue";
import { useGitkutI18n } from "../i18n";
import {
  acceptTestimonial,
  declineTestimonial,
  deleteTestimonial,
  getOwnTestimonials,
  reportTestimonial,
} from "../services/gitkutApi";
import type { TestimonialActions } from "../types/gitkut";
import { sessionFailed } from "../utils/session";
import { testimonialErrorKey } from "../utils/testimonials";

const { t } = useGitkutI18n();
const session = useGitkutSession();
const { me, error: sessionError, signingOut, signIn, signOut } = session;

await session.ready;

if (!me.value && !sessionError.value) {
  await navigateTo("/", { replace: true });
}

// No answer about who is signed in: say so, instead of a page that never comes.
const loadFailed = computed(() => sessionFailed(me.value, sessionError.value));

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

function retry() {
  window.location.reload();
}

useHead(() => ({ title: `${t("testimonials.yours")} | Gitkut` }));
</script>

<template>
  <GitkutNotice
    v-if="loadFailed"
    alert
    :eyebrow="t('testimonials.yours')"
    :title="t('page.error.title')"
    :body="t('home.error.body')"
    @login="signIn"
  >
    <RetroButton @click="retry">
      <RotateCcw class="h-4 w-4" />
      {{ t("home.error.retry") }}
    </RetroButton>
  </GitkutNotice>

  <GitkutProfilePageSkeleton v-else-if="!me" />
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
