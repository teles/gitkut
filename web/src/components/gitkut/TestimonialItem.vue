<script setup lang="ts">
import { computed, ref } from "vue";
import { useGitkutI18n } from "../../i18n";
import type {
  GitkutTestimonial,
  ReportReason,
  TestimonialActions,
} from "../../types/gitkut";
import { formatGitkutDate } from "../../utils/gitkutDisplay";
import { writeTestimonialPath } from "../../utils/testimonials";
import RetroAvatar from "../retro/RetroAvatar.vue";
import RetroButton from "../retro/RetroButton.vue";

const props = withDefaults(
  defineProps<{
    testimonial: GitkutTestimonial;
    /** The person in it is who it is about, not who wrote it. */
    written?: boolean;
    /** Cut long texts, with a link to the whole of them. */
    readAllPath?: string;
    /** Only the ones that make sense here: each one becomes a button. */
    actions?: TestimonialActions;
  }>(),
  { written: false, readAllPath: "", actions: () => ({}) },
);

type Question = "accept" | "decline" | "remove" | "report";

const REPORT_REASONS: ReportReason[] = ["spam", "abuse", "other"];
// About as much as six lines hold.
const LONG = 320;

const { t, locale } = useGitkutI18n();

const asking = ref<Question | null>(null);
const busy = ref(false);
const error = ref("");
const cut = computed(
  () => Boolean(props.readAllPath) && props.testimonial.message.length > LONG,
);
const declineText = computed(() =>
  props.testimonial.accepted
    ? (["testimonials.takeOff", "testimonials.takeOff.confirm"] as const)
    : (["testimonials.decline", "testimonials.decline.confirm"] as const),
);

function ask(question: Question) {
  asking.value = asking.value === question ? null : question;
  error.value = "";
}

async function run(action: Promise<string> | undefined) {
  busy.value = true;
  error.value = (await action) ?? "";
  busy.value = false;

  if (!error.value) {
    asking.value = null;
  }
}

const linkClass =
  "gitkut-focus rounded font-mono text-[11px] font-bold text-gitkut-muted hover:text-gitkut-primaryDark hover:underline";
</script>

<template>
  <article
    class="flex gap-3 rounded-lg border border-gitkut-lineSoft bg-gitkut-cardSoft p-3 shadow-inset"
  >
    <RetroAvatar
      class="shrink-0"
      :src="testimonial.person.avatarUrl"
      alt=""
      :name="testimonial.person.name"
      size="sm"
    />
    <div class="min-w-0 flex-1">
      <p class="flex flex-wrap items-baseline gap-x-2 text-sm">
        <component
          :is="testimonial.person.slug ? 'a' : 'span'"
          class="font-bold"
          :class="{ 'text-gitkut-primary hover:underline': testimonial.person.slug }"
          :href="testimonial.person.slug ? `/${testimonial.person.slug}` : undefined"
        >
          {{
            written
              ? t("testimonials.about", { name: testimonial.person.name })
              : testimonial.person.name
          }}
        </component>
        <time
          class="text-xs italic text-gitkut-muted"
          :datetime="testimonial.writtenAt"
        >
          {{ formatGitkutDate(testimonial.writtenAt, locale) }}
        </time>
        <span
          v-if="written"
          class="rounded-full border px-2 text-xs"
          :class="
            testimonial.accepted
              ? 'border-gitkut-line bg-gitkut-bluePill'
              : 'border-gitkut-yellowLine bg-gitkut-yellow text-[#554245]'
          "
        >
          {{
            t(
              testimonial.accepted
                ? "testimonials.status.shown"
                : "testimonials.status.waiting",
              { name: testimonial.person.name },
            )
          }}
        </span>
      </p>

      <blockquote
        class="mt-2 whitespace-pre-line break-words text-sm leading-6 text-gitkut-ink"
        :class="{ 'line-clamp-6': cut }"
      >
        {{ testimonial.message }}
      </blockquote>
      <a
        v-if="cut"
        class="text-xs font-bold text-gitkut-primary hover:underline"
        :href="readAllPath"
      >
        {{ t("testimonials.readAll") }}
      </a>

      <div
        v-if="Object.keys(actions).length && !asking"
        class="mt-3 flex flex-wrap items-center gap-3"
      >
        <RetroButton v-if="actions.accept" size="sm" @click="ask('accept')">
          {{ t("testimonials.accept") }}
        </RetroButton>
        <RetroButton
          v-if="actions.decline && !testimonial.accepted"
          variant="ghost"
          size="sm"
          @click="ask('decline')"
        >
          {{ t(declineText[0]) }}
        </RetroButton>
        <button
          v-else-if="actions.decline"
          type="button"
          :class="linkClass"
          @click="ask('decline')"
        >
          {{ t(declineText[0]) }}
        </button>
        <template v-if="actions.remove">
          <a
            v-if="testimonial.person.slug"
            :class="linkClass"
            :href="writeTestimonialPath(testimonial.person.slug)"
          >
            {{ t("testimonials.edit") }}
          </a>
          <button type="button" :class="linkClass" @click="ask('remove')">
            {{ t("scraps.delete") }}
          </button>
        </template>
        <button
          v-if="actions.report"
          type="button"
          :class="linkClass"
          @click="ask('report')"
        >
          {{ t("report.action") }}
        </button>
      </div>

      <div
        v-if="asking"
        class="mt-3 rounded-lg border border-gitkut-line bg-white p-3 text-sm"
      >
        <p class="font-bold">
          {{
            asking === "accept"
              ? t("testimonials.accept.confirm")
              : asking === "decline"
                ? t(declineText[1])
                : asking === "remove"
                  ? t("testimonials.delete.confirm")
                  : t("testimonials.report.why")
          }}
        </p>
        <p v-if="asking === 'report'" class="mt-1 text-xs text-gitkut-muted">
          {{ t(actions.decline ? "report.hint.own" : "testimonials.report.hint") }}
        </p>
        <div class="mt-2 flex flex-wrap gap-2">
          <template v-if="asking === 'report'">
            <RetroButton
              v-for="reason in REPORT_REASONS"
              :key="reason"
              variant="secondary"
              size="sm"
              :disabled="busy"
              @click="run(actions.report?.(testimonial, reason))"
            >
              {{ t(`report.${reason}`) }}
            </RetroButton>
          </template>
          <RetroButton
            v-else
            size="sm"
            :disabled="busy"
            @click="run(actions[asking]?.(testimonial))"
          >
            {{
              asking === "accept"
                ? t("testimonials.accept.yes")
                : asking === "decline"
                  ? t(declineText[0])
                  : t("scraps.deleteYes")
            }}
          </RetroButton>
          <RetroButton
            variant="ghost"
            size="sm"
            :disabled="busy"
            @click="asking = null"
          >
            {{ t("scraps.cancel") }}
          </RetroButton>
        </div>
      </div>

      <p v-if="error" class="mt-2 text-sm text-gitkut-primaryDark" role="alert">
        {{ error }}
      </p>
    </div>
  </article>
</template>
