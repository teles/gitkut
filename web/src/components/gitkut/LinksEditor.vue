<script setup lang="ts">
import { ArrowDown, ArrowUp, Link2, Plus } from "lucide-vue-next";
import { computed, ref, useId } from "vue";
import { useGitkutI18n } from "../../i18n";
import {
  describeLinks,
  MAX_LINKS,
  normalizeLink,
  shortAddress,
} from "../../utils/links";
import { moveItem } from "../../utils/profileEditor";
import RetroBadge from "../retro/RetroBadge.vue";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";
import LinkIcon from "./LinkIcon.vue";

const props = defineProps<{
  /** What the person shows on their GitHub profile. */
  suggestions: string[];
  disabled?: boolean;
}>();

const links = defineModel<string[]>({ required: true });
const { t } = useGitkutI18n();
const fieldId = useId();
const errorId = `${fieldId}-error`;
const typed = ref("");
const error = ref("");

const chosen = computed(() => describeLinks(links.value));
const offered = computed(() =>
  describeLinks(props.suggestions).filter(({ href }) => !links.value.includes(href)),
);
const full = computed(() => links.value.length >= MAX_LINKS);

function add(link: string) {
  if (!full.value && !links.value.includes(link)) {
    links.value = [...links.value, link];
  }
}

// Also when the field is left, so an address never stays behind on saving.
function addTyped() {
  error.value = "";

  if (!typed.value.trim()) {
    return;
  }

  const link = normalizeLink(typed.value);

  if (!link) {
    error.value = t("links.invalid");
    return;
  }

  add(link);
  typed.value = "";
}
</script>

<template>
  <RetroCard :title="t('links.title')">
    <template #icon>
      <Link2 class="h-5 w-5 text-gitkut-primary" />
    </template>
    <template #actions>
      <RetroBadge tone="pink">
        {{ t("links.count", { count: links.length, max: MAX_LINKS }) }}
      </RetroBadge>
    </template>

    <p class="mb-3 text-sm text-gitkut-muted">{{ t("links.hint") }}</p>

    <ol v-if="chosen.length" class="mb-4 space-y-2">
      <li
        v-for="(link, index) in chosen"
        :key="link.href"
        class="flex items-center gap-2 rounded-lg border border-gitkut-line bg-gitkut-cardSoft px-3 py-2 shadow-inset"
      >
        <button
          class="gitkut-focus rounded p-1 text-gitkut-muted hover:text-gitkut-primary disabled:opacity-30"
          type="button"
          :disabled="disabled || index === 0"
          :aria-label="t('editProfile.repos.up', { name: shortAddress(link.href) })"
          @click="links = moveItem(links, index, -1)"
        >
          <ArrowUp class="h-4 w-4" />
        </button>
        <button
          class="gitkut-focus rounded p-1 text-gitkut-muted hover:text-gitkut-primary disabled:opacity-30"
          type="button"
          :disabled="disabled || index === chosen.length - 1"
          :aria-label="t('editProfile.repos.down', { name: shortAddress(link.href) })"
          @click="links = moveItem(links, index, 1)"
        >
          <ArrowDown class="h-4 w-4" />
        </button>
        <LinkIcon :path="link.icon" />
        <a
          class="min-w-0 break-all text-sm font-bold hover:text-gitkut-primary hover:underline"
          :href="link.href"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ shortAddress(link.href) }}
        </a>
        <button
          class="gitkut-focus ml-auto rounded text-xs font-bold text-gitkut-primary hover:underline"
          type="button"
          :disabled="disabled"
          :aria-label="
            t('editProfile.repos.removeNamed', { name: shortAddress(link.href) })
          "
          @click="links = links.filter((other) => other !== link.href)"
        >
          {{ t("editProfile.repos.remove") }}
        </button>
      </li>
    </ol>

    <p v-if="full" class="text-xs text-gitkut-muted" role="status">
      {{ t("editProfile.repos.full") }}
    </p>
    <template v-else>
      <label class="text-sm font-bold" :for="fieldId">{{ t("links.address") }}</label>
      <div class="mt-1 flex gap-2">
        <!-- Enter adds the link; it must not save the whole form. -->
        <input
          :id="fieldId"
          v-model="typed"
          class="gitkut-focus block w-full min-w-0 rounded-lg border bg-white px-3 py-2 text-sm leading-5 shadow-inset"
          :class="error ? 'border-gitkut-primary' : 'border-gitkut-line'"
          type="text"
          inputmode="url"
          autocapitalize="none"
          autocomplete="off"
          spellcheck="false"
          placeholder="dev.to/ana"
          :disabled="disabled"
          :aria-invalid="Boolean(error) || undefined"
          :aria-describedby="error ? errorId : undefined"
          @keydown.enter.prevent="addTyped"
          @change="addTyped"
        />
        <RetroButton
          variant="secondary"
          size="sm"
          :disabled="disabled"
          @click="addTyped"
        >
          {{ t("editProfile.repos.add") }}
        </RetroButton>
      </div>
      <p
        v-if="error"
        :id="errorId"
        class="mt-1 text-sm text-gitkut-primaryDark"
        role="alert"
      >
        {{ error }}
      </p>

      <template v-if="offered.length">
        <p class="mt-4 text-sm font-bold">{{ t("links.suggestions") }}</p>
        <div class="mt-2 flex flex-wrap gap-2">
          <button
            v-for="link in offered"
            :key="link.href"
            type="button"
            class="gitkut-focus inline-flex min-w-0 items-center gap-1.5 rounded-full border border-gitkut-line bg-white px-3 py-1.5 text-xs hover:border-gitkut-primary hover:bg-gitkut-cardSoft"
            :disabled="disabled"
            :aria-label="
              t('editProfile.repos.addNamed', { name: shortAddress(link.href) })
            "
            @click="add(link.href)"
          >
            <Plus class="h-3.5 w-3.5 shrink-0 text-gitkut-primary" aria-hidden="true" />
            <LinkIcon :path="link.icon" />
            <span class="min-w-0 break-all">{{ shortAddress(link.href) }}</span>
          </button>
        </div>
      </template>
    </template>
  </RetroCard>
</template>
