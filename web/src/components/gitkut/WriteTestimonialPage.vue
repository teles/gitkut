<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutMe, GitkutTestimonialDraft } from "../../types/gitkut";
import { getDisplayName } from "../../utils/gitkutDisplay";
import { countCharacters } from "../../utils/scraps";
import {
  canSendTestimonial,
  findCliche,
  firstName,
  TESTIMONIAL_MAX_LENGTH,
  TESTIMONIALS_PATH,
} from "../../utils/testimonials";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";
import CopyButton from "./CopyButton.vue";
import GitkutFooter from "./GitkutFooter.vue";
import GitkutTopbar from "./GitkutTopbar.vue";
import TestimonialItem from "./TestimonialItem.vue";
import TestimonialQuiz from "./TestimonialQuiz.vue";

// The first thing it asks is how the person wants to write. The questions are an
// offer: neither way is the default, and changing between them loses nothing.
const props = withDefaults(
  defineProps<{
    me: GitkutMe;
    friend: { name: string; slug: string };
    draft: GitkutTestimonialDraft;
    /** When the two became friends. */
    since?: string | null;
    /** Resolves to a message when it fails, and to an empty string otherwise. */
    send: (message: string) => Promise<string>;
    loading?: boolean;
  }>(),
  { since: null, loading: false },
);

defineEmits<{ logout: [] }>();

const { t } = useGitkutI18n();

const fieldId = useId();
const existing = props.draft.testimonial;
const text = ref(existing?.message ?? "");
const mode = ref<"choose" | "own" | "help">(existing ? "own" : "choose");
const ignored = ref<string[]>([]);
const sending = ref(false);
const sent = ref(false);
const error = ref("");

const name = computed(() => firstName(props.friend.name));
const length = computed(() => countCharacters(text.value));
const tooLong = computed(() => length.value > TESTIMONIAL_MAX_LENGTH);
const changed = computed(() => text.value.trim() !== (existing?.message ?? ""));
const cliche = computed(() => findCliche(text.value, ignored.value));
const preview = computed(() => ({
  id: "preview",
  message: text.value.trim(),
  writtenAt: new Date().toISOString(),
  accepted: true,
  person: {
    username: props.me.username,
    name: getDisplayName(props.me),
    avatarUrl: props.me.avatarUrl,
    slug: null,
  },
}));

function finishHelp(draft: string) {
  text.value = draft;
  mode.value = "own";
}

async function submit() {
  if (sending.value || !canSendTestimonial(text.value)) {
    return;
  }

  sending.value = true;
  error.value = await props.send(text.value);
  sending.value = false;
  sent.value = !error.value;
}

// The browser asks before throwing away what was not sent.
function guard(event: BeforeUnloadEvent) {
  if (!sent.value && (mode.value === "help" || (text.value.trim() && changed.value))) {
    event.preventDefault();
  }
}

onMounted(() => window.addEventListener("beforeunload", guard));
onBeforeUnmount(() => window.removeEventListener("beforeunload", guard));
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar :me="me" :loading="loading" @logout="$emit('logout')" />
    <main class="mx-auto w-full max-w-5xl flex-grow space-y-4 px-4 py-5 md:px-6">
      <a
        class="text-sm font-bold text-gitkut-primary hover:underline"
        :href="`/${friend.slug}`"
      >
        ← {{ friend.name }}
      </a>
      <h1 class="text-2xl font-bold">
        {{ t("testimonial.title", { name: friend.name }) }}
      </h1>

      <RetroCard v-if="sent" role="status">
        <p class="text-lg font-bold">{{ t("testimonial.sent", { name }) }}</p>
        <p class="mt-1 text-sm text-gitkut-muted">{{ t("testimonial.sent.hint") }}</p>
        <div class="mt-4 flex flex-wrap gap-2">
          <RetroButton :href="`/${friend.slug}`">
            {{ t("testimonial.sent.back", { name }) }}
          </RetroButton>
          <RetroButton variant="ghost" :href="TESTIMONIALS_PATH">
            {{ t("testimonials.yours") }}
          </RetroButton>
        </div>
      </RetroCard>

      <section v-else-if="mode === 'choose'">
        <h2 class="text-lg font-bold">{{ t("testimonial.start") }}</h2>
        <div class="mt-3 grid gap-4 md:grid-cols-2">
          <button
            v-for="option in ['own', 'help'] as const"
            :key="option"
            type="button"
            class="gitkut-card-frame gitkut-focus flex flex-col p-6 text-left transition hover:border-gitkut-primary hover:bg-gitkut-cardSoft"
            @click="mode = option"
          >
            <span class="block text-lg font-bold text-gitkut-primary">
              {{ t(`testimonial.start.${option}`) }}
            </span>
            <span class="mt-1 block text-sm leading-6 text-gitkut-muted">
              {{ t(`testimonial.start.${option}.hint`) }}
            </span>
          </button>
        </div>
        <p class="mt-3 text-sm text-gitkut-muted">
          {{ t("testimonial.start.switch") }}
        </p>
      </section>

      <TestimonialQuiz
        v-else-if="mode === 'help'"
        :name="name"
        :before="text"
        :since="since"
        :last-scrap="draft.lastScrap"
        @done="finishHelp"
      />

      <RetroCard v-else>
        <form @submit.prevent="submit">
          <label class="text-lg font-bold" :for="fieldId">{{
            t("testimonial.yours")
          }}</label>
          <p
            v-if="existing?.accepted"
            class="mt-2 rounded-lg border border-gitkut-yellowLine bg-gitkut-yellow p-3 text-sm text-[#554245]"
          >
            {{ t("testimonial.rewrites", { name }) }}
          </p>
          <textarea
            :id="fieldId"
            v-model="text"
            class="gitkut-focus mt-3 block w-full resize-y rounded-lg border bg-white px-4 py-3 text-base leading-7 shadow-inset"
            :class="tooLong ? 'border-gitkut-primary' : 'border-gitkut-line'"
            rows="8"
            :placeholder="t('testimonial.placeholder', { name })"
            :aria-invalid="tooLong || undefined"
            :disabled="sending"
          />
          <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              class="gitkut-focus rounded text-sm font-bold text-gitkut-muted hover:text-gitkut-primary hover:underline"
              @click="mode = 'help'"
            >
              {{ t("testimonial.toHelp") }}
            </button>
            <span
              class="font-mono text-[11px] font-bold"
              :class="tooLong ? 'text-gitkut-primary' : 'text-gitkut-muted'"
            >
              {{ t("scraps.counter", { count: length, max: TESTIMONIAL_MAX_LENGTH }) }}
            </span>
          </div>

          <p
            v-if="cliche"
            class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-gitkut-yellowLine bg-gitkut-yellow p-3 text-sm text-[#554245]"
          >
            {{ t("testimonial.cliche", { label: cliche }) }}
            <button
              type="button"
              class="gitkut-focus rounded font-bold underline"
              @click="ignored.push(cliche.toLowerCase())"
            >
              {{ t("testimonial.cliche.ignore") }}
            </button>
          </p>

          <div v-if="text.trim()" class="mt-5">
            <p class="mb-2 text-sm font-bold">{{ t("testimonial.preview") }}</p>
            <TestimonialItem :testimonial="preview" />
          </div>

          <p class="mt-5 text-sm">{{ t("testimonial.reads", { name }) }}</p>
          <p class="mt-1 text-sm text-gitkut-muted">{{ t("testimonial.shy") }}</p>
          <p v-if="error" class="mt-3 text-sm text-gitkut-primaryDark" role="alert">
            {{ error }}
          </p>
          <div class="mt-4 flex flex-wrap items-center gap-3">
            <RetroButton
              type="submit"
              :disabled="sending || !changed || !canSendTestimonial(text)"
            >
              {{ sending ? t("testimonial.sending") : t("testimonial.send", { name }) }}
            </RetroButton>
            <template v-if="text.trim()">
              <CopyButton
                :text="() => text.trim()"
                :label="t('testimonial.copy')"
                :copied-label="t('testimonial.copied')"
              />
              <span class="text-xs text-gitkut-muted">
                {{ t("testimonial.copy.hint") }}
              </span>
            </template>
          </div>
        </form>
      </RetroCard>
    </main>
    <GitkutFooter />
  </div>
</template>
