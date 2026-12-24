<script setup lang="ts">
import { computed, nextTick, ref, useId } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { GitkutTestimonialDraft } from "../../types/gitkut";
import { formatGitkutDate } from "../../utils/gitkutDisplay";
import {
  composeDraft,
  isTextStep,
  openersFor,
  PLACES,
  QUIZ_STEPS,
  toSentence,
  traitAfterPlace,
  traitsFor,
  type Place,
  type TextStep,
  type Trait,
} from "../../utils/testimonials";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";

// Asks one thing at a time. It never writes: every word of the draft was typed
// by the person, or is a way to start that they picked.
const props = defineProps<{
  /** The friend's first name. */
  name: string;
  /** What was written before; the answers go after it. */
  before: string;
  since: string | null;
  lastScrap: GitkutTestimonialDraft["lastScrap"];
}>();

const emit = defineEmits<{
  /** The draft, when the questions are over or the person wants to just write. */
  done: [text: string];
}>();

const { t, locale } = useGitkutI18n();

const fieldId = useId();
const heading = ref<HTMLElement | null>(null);
const index = ref(0);
const place = ref<Place | null>(null);
const trait = ref<Trait | null>(null);
// The place in the list of openers, or -1 for none, so it follows the language.
const openers = ref<Record<TextStep, number>>({ met: 0, story: 0, last: 0 });
const answers = ref<Record<TextStep, string>>({ met: "", story: "", last: "" });

const step = computed(() => QUIZ_STEPS[index.value] ?? "place");
const textStep = computed(() => (isTextStep(step.value) ? step.value : null));

function openerText(of: TextStep): string {
  const key = openersFor(of, place.value)[openers.value[of]];

  return key ? t(key, { name: props.name }) : "";
}

const draft = computed(() =>
  composeDraft(props.before, {
    met: toSentence(openerText("met"), answers.value.met),
    story: toSentence(openerText("story"), answers.value.story),
    last: toSentence(openerText("last"), answers.value.last),
  }),
);
const question = computed(() => {
  switch (step.value) {
    case "place":
      return t("testimonial.place", { name: props.name });
    case "met":
      return t("testimonial.met");
    case "trait":
      return t("testimonial.trait", { name: props.name });
    case "story":
      return trait.value && trait.value !== "other"
        ? t("testimonial.story")
        : t("testimonial.story.any");
    default:
      return t("testimonial.last");
  }
});
const answered = computed(() => {
  if (textStep.value) {
    return Boolean(answers.value[textStep.value].trim());
  }

  return Boolean(step.value === "place" ? place.value : trait.value);
});

function choosePlace(option: Place | null) {
  trait.value = traitAfterPlace(trait.value, place.value, option);
  place.value = option;
}

async function go(by: 1 | -1) {
  if (index.value + by >= QUIZ_STEPS.length) {
    emit("done", draft.value);
    return;
  }

  index.value += by;
  await nextTick();
  heading.value?.focus();
}

function skip() {
  if (textStep.value) {
    answers.value[textStep.value] = "";
  } else if (step.value === "place") {
    // Going back to skip the place must not leave a trait of the old one.
    choosePlace(null);
  } else {
    trait.value = null;
  }

  void go(1);
}

const linkClass =
  "gitkut-focus rounded text-sm font-bold text-gitkut-muted hover:text-gitkut-primary hover:underline";
const optionClass =
  "gitkut-focus w-full rounded-lg border px-4 py-3 text-left text-sm transition";
</script>

<template>
  <div class="grid gap-4 lg:grid-cols-5">
    <RetroCard class="lg:col-span-3">
      <p class="text-xs text-gitkut-muted">
        {{ t("testimonial.step", { page: index + 1, pages: QUIZ_STEPS.length }) }}
      </p>
      <h2 ref="heading" tabindex="-1" class="mt-1 text-xl font-bold outline-none">
        {{ question }}
      </h2>

      <div v-if="step === 'place'" class="mt-4 space-y-2" role="group">
        <button
          v-for="option in PLACES"
          :key="option"
          type="button"
          :class="[
            optionClass,
            place === option
              ? 'border-gitkut-primary bg-gitkut-pinkSoft font-bold'
              : 'border-gitkut-line bg-white hover:bg-gitkut-cardSoft',
          ]"
          :aria-pressed="place === option"
          @click="choosePlace(option)"
        >
          {{ t(`testimonial.place.${option}`) }}
        </button>
      </div>

      <div v-else-if="step === 'trait'" class="mt-4 space-y-2" role="group">
        <button
          v-for="option in traitsFor(place)"
          :key="option"
          type="button"
          :class="[
            optionClass,
            trait === option
              ? 'border-gitkut-primary bg-gitkut-pinkSoft font-bold'
              : 'border-gitkut-line bg-white hover:bg-gitkut-cardSoft',
          ]"
          :aria-pressed="trait === option"
          @click="trait = option"
        >
          {{ t(`testimonial.trait.${option}`) }}
        </button>
      </div>

      <template v-else-if="textStep">
        <p
          v-if="step === 'story' && trait && trait !== 'other'"
          class="mt-1 text-sm italic text-gitkut-muted"
        >
          {{ t(`testimonial.trait.${trait}`) }}
        </p>
        <p class="mt-4 text-xs text-gitkut-muted">
          {{ t("testimonial.opener.label") }}
        </p>
        <div class="mt-2 flex flex-wrap gap-2" role="group">
          <button
            v-for="(key, option) in [...openersFor(textStep, place), null]"
            :key="option"
            type="button"
            class="gitkut-focus rounded-full border px-3 py-1 text-xs"
            :class="
              openers[textStep] === (key ? option : -1)
                ? 'border-gitkut-primary bg-gitkut-pinkSoft font-bold'
                : 'border-gitkut-line bg-white hover:bg-gitkut-cardSoft'
            "
            :aria-pressed="openers[textStep] === (key ? option : -1)"
            @click="openers[textStep] = key ? option : -1"
          >
            {{ key ? `${t(key, { name })}…` : t("testimonial.opener.none") }}
          </button>
        </div>
        <label class="mt-4 block text-sm font-bold text-gitkut-primary" :for="fieldId">
          {{
            openerText(textStep) ? `${openerText(textStep)}…` : t("testimonial.answer")
          }}
        </label>
        <textarea
          :id="fieldId"
          v-model="answers[textStep]"
          class="gitkut-focus mt-1 block w-full resize-y rounded-lg border border-gitkut-line bg-white px-4 py-3 text-sm leading-6 shadow-inset"
          rows="3"
        />

        <template v-if="step === 'story'">
          <p
            class="mt-3 rounded-lg border border-gitkut-yellowLine bg-gitkut-yellow p-3 text-sm text-[#554245]"
          >
            {{ t("testimonial.story.hint") }}
          </p>
          <div
            v-if="since || lastScrap"
            class="mt-3 rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-3 text-sm"
          >
            <p class="font-bold">{{ t("testimonial.memory") }}</p>
            <p v-if="since" class="mt-1 text-gitkut-muted">
              {{
                t("testimonial.memory.since", { date: formatGitkutDate(since, locale) })
              }}
            </p>
            <template v-if="lastScrap">
              <p class="mt-1 text-gitkut-muted">
                {{ t("testimonial.memory.scrap", { name: lastScrap.authorName }) }}
              </p>
              <q class="line-clamp-3 break-words italic">{{ lastScrap.message }}</q>
            </template>
          </div>
        </template>
      </template>

      <div class="mt-5 flex items-center gap-4 border-t border-gitkut-lineSoft pt-4">
        <button v-if="index > 0" type="button" :class="linkClass" @click="go(-1)">
          {{ t("testimonial.back") }}
        </button>
        <button type="button" :class="linkClass" @click="skip">
          {{ t("testimonial.skip") }}
        </button>
        <RetroButton class="ml-auto" :disabled="!answered" @click="go(1)">
          {{
            index === QUIZ_STEPS.length - 1
              ? t("testimonial.finish")
              : t("testimonial.next")
          }}
        </RetroButton>
      </div>
    </RetroCard>

    <RetroCard class="self-start lg:col-span-2" :title="t('testimonial.yours')">
      <p
        class="whitespace-pre-line break-words text-sm leading-6"
        :class="{ 'text-gitkut-muted': !draft }"
      >
        {{ draft || t("testimonial.draft.empty") }}
      </p>
      <button
        type="button"
        class="mt-4 text-left"
        :class="linkClass"
        @click="emit('done', draft)"
      >
        {{ t("testimonial.toOwn") }}
      </button>
    </RetroCard>
  </div>
</template>
