<script setup lang="ts">
import { ref } from "vue";
import { useGitkutI18n, type Locale } from "../../i18n";
import { badgeMarkdown, badgeUrl, type BadgeFile } from "../../utils/share";
import RetroCard from "../retro/RetroCard.vue";
import CopyButton from "./CopyButton.vue";

// Two badges that bring the readers of a GitHub README to someone's page.
defineProps<{
  apiUrl: string;
  slug: string;
  /** Changes when the profile does, so the preview is not an old copy. */
  version: number;
}>();

const { t, locale } = useGitkutI18n();
// A README may be in another language than the one its owner reads Gitkut in.
const badgeLocale = ref<Locale>(locale.value);
const LANGUAGES: { locale: Locale; name: string }[] = [
  { locale: "en", name: "English" },
  { locale: "pt-BR", name: "Português" },
];
const BADGES = [
  { file: "badge-card.svg", label: "readme.card" },
  { file: "badge.svg", label: "readme.small" },
] as const satisfies readonly { file: BadgeFile; label: string }[];
</script>

<template>
  <RetroCard :title="t('readme.title')">
    <p class="text-sm text-gitkut-muted">{{ t("readme.hint") }}</p>
    <fieldset class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      <legend class="float-left mr-4 font-bold">{{ t("readme.language") }}</legend>
      <label
        v-for="language in LANGUAGES"
        :key="language.locale"
        class="flex cursor-pointer items-center gap-2"
      >
        <input
          v-model="badgeLocale"
          type="radio"
          name="readme-language"
          class="accent-gitkut-primary"
          :value="language.locale"
        />
        <span :lang="language.locale">{{ language.name }}</span>
      </label>
    </fieldset>
    <ul class="mt-4 space-y-4">
      <li v-for="badge in BADGES" :key="badge.file" class="space-y-2">
        <div
          class="flex justify-center rounded-lg border border-dashed border-gitkut-line bg-white p-3"
        >
          <img
            class="h-auto max-w-full"
            :src="`${badgeUrl(apiUrl, slug, badge.file, badgeLocale)}&v=${version}`"
            :alt="t(badge.label)"
          />
        </div>
        <CopyButton
          block
          :text="() => badgeMarkdown(apiUrl, slug, badge.file, badgeLocale)"
          :label="t('readme.copy', { name: t(badge.label) })"
          :copied-label="t('readme.copied')"
        />
      </li>
    </ul>
  </RetroCard>
</template>
