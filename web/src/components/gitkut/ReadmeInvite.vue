<script setup lang="ts">
import { BookOpen, ExternalLink } from "lucide-vue-next";
import { useGitkutI18n } from "../../i18n";
import { NEW_README_REPO_URL } from "../../utils/readme";
import RetroButton from "../retro/RetroButton.vue";
import CopyButton from "./CopyButton.vue";

// Stands where the README would be, for an owner who has none. Only they see
// it, and it is gone as soon as the README is there.
const { t } = useGitkutI18n();
</script>

<template>
  <section
    class="rounded-lg border border-dashed border-gitkut-line p-4"
    :aria-label="t('readmeInvite.title')"
  >
    <h2 class="flex items-center gap-2 font-bold text-gitkut-ink">
      <BookOpen class="h-5 w-5 shrink-0 text-gitkut-primary" />
      {{ t("readmeInvite.title") }}
    </h2>
    <p class="mt-1 text-sm leading-6 text-gitkut-muted">
      {{ t("readmeInvite.body") }}
    </p>

    <details class="mt-2 text-sm">
      <summary
        class="gitkut-focus w-fit cursor-pointer rounded font-bold text-gitkut-primary hover:underline"
      >
        {{ t("readmeInvite.how") }}
      </summary>
      <ol class="mt-2 list-decimal space-y-1 pl-5 leading-6 text-gitkut-ink">
        <li>{{ t("readmeInvite.step.create") }}</li>
        <li>{{ t("readmeInvite.step.paste") }}</li>
      </ol>
      <pre
        class="mt-3 whitespace-pre-wrap break-words rounded-lg border border-gitkut-line bg-white p-3 font-mono text-xs leading-5 text-gitkut-ink"
        >{{ t("readmeInvite.example") }}</pre>
      <div class="mt-3 flex flex-wrap gap-2">
        <RetroButton
          variant="secondary"
          size="sm"
          :href="NEW_README_REPO_URL"
          target="_blank"
          rel="noreferrer"
        >
          <ExternalLink class="h-4 w-4" />
          {{ t("readmeSetup.create") }}
        </RetroButton>
        <CopyButton
          :text="() => t('readmeInvite.example')"
          :label="t('readmeInvite.copy')"
          :copied-label="t('readmeInvite.copied')"
        />
      </div>
      <p class="mt-2 text-xs text-gitkut-muted">{{ t("readmeSetup.delay") }}</p>
    </details>
    <p class="mt-2 text-xs text-gitkut-muted">{{ t("readmeInvite.onlyYou") }}</p>
  </section>
</template>
