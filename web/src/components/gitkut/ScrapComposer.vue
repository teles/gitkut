<script setup lang="ts">
import { LogIn, Send } from "lucide-vue-next";
import { computed, ref, useId } from "vue";
import { useGitkutI18n } from "../../i18n";
import { canPostScrap, countCharacters, SCRAP_MAX_LENGTH } from "../../utils/scraps";
import RetroButton from "../retro/RetroButton.vue";

const props = withDefaults(
  defineProps<{
    placeholder: string;
    /** Whether somebody is signed in and can write. */
    signedIn?: boolean;
    busy?: boolean;
    /** An already translated message about the last attempt. */
    error?: string;
    /** A smaller box, used for replies. */
    compact?: boolean;
    cancellable?: boolean;
    /** What to know before writing. */
    note?: string;
  }>(),
  {
    signedIn: false,
    busy: false,
    error: "",
    compact: false,
    cancellable: false,
    note: "",
  },
);

const emit = defineEmits<{
  /** `done` is called with true once the scrap is stored, to clear the box. */
  submit: [message: string, done: (posted: boolean) => void];
  cancel: [];
  login: [];
}>();

const { t } = useGitkutI18n();
const fieldId = useId();
const text = ref("");

const length = computed(() => countCharacters(text.value));
const tooLong = computed(() => length.value > SCRAP_MAX_LENGTH);
const canSubmit = computed(() => canPostScrap(text.value) && !props.busy);

function submit() {
  if (!canSubmit.value) {
    return;
  }

  emit("submit", text.value, (posted) => {
    if (posted) {
      text.value = "";
    }
  });
}
</script>

<template>
  <form v-if="signedIn" class="space-y-2" @submit.prevent="submit">
    <label class="sr-only" :for="fieldId">{{ t("scraps.messageLabel") }}</label>
    <textarea
      :id="fieldId"
      v-model="text"
      class="gitkut-focus block w-full resize-y rounded-lg border border-gitkut-line bg-white px-4 py-3 text-sm leading-5 shadow-inset"
      :class="{ 'border-gitkut-primary': tooLong }"
      :rows="compact ? 2 : 3"
      :placeholder="placeholder"
      :disabled="busy"
      :aria-invalid="tooLong || undefined"
      @keydown.enter.meta.prevent="submit"
      @keydown.enter.ctrl.prevent="submit"
    />

    <div class="flex flex-wrap items-center justify-between gap-2">
      <span
        class="font-mono text-[11px] font-bold"
        :class="tooLong ? 'text-gitkut-primary' : 'text-gitkut-muted'"
      >
        {{ t("scraps.counter", { count: length, max: SCRAP_MAX_LENGTH }) }}
      </span>

      <div class="flex items-center gap-2">
        <RetroButton
          v-if="cancellable"
          variant="ghost"
          size="sm"
          :disabled="busy"
          @click="emit('cancel')"
        >
          {{ t("scraps.cancel") }}
        </RetroButton>
        <RetroButton type="submit" :size="compact ? 'sm' : 'md'" :disabled="!canSubmit">
          <Send class="h-4 w-4" />
          {{ busy ? t("scraps.posting") : t("scraps.post") }}
        </RetroButton>
      </div>
    </div>

    <p v-if="note" class="text-xs text-gitkut-muted">{{ note }}</p>

    <p v-if="error" class="text-sm text-gitkut-primaryDark" role="alert">
      {{ error }}
    </p>
  </form>

  <RetroButton v-else variant="secondary" block @click="emit('login')">
    <LogIn class="h-4 w-4" />
    {{ t("scraps.signInToWrite") }}
  </RetroButton>
</template>
