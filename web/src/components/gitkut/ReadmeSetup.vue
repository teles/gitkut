<script setup lang="ts">
import { BookOpen, ExternalLink } from "lucide-vue-next";
import { useGitkutI18n } from "../../i18n";
import { NEW_README_REPO_URL, readmeRepoUrl } from "../../utils/readme";
import { useSettingControl } from "../../utils/settingControl";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";

// How someone gets a README on their page. It is written on GitHub, not here.
const props = defineProps<{
  username: string;
  /** They have one, and it is on their page. */
  exists: boolean;
  /** They want it on their page. Off, Gitkut does not even look for it. */
  shown: boolean;
  saving?: boolean;
  /** An already translated message about the last change. */
  error?: string;
}>();

defineEmits<{ setShown: [value: boolean] }>();

const { t } = useGitkutI18n();
// Ticked as clicked while it is saved; back as it was if that fails.
const box = useSettingControl(
  () => props.shown,
  () => Boolean(props.saving),
);
</script>

<template>
  <RetroCard :title="t('readmeSetup.title')">
    <template #icon>
      <BookOpen class="h-5 w-5 text-gitkut-primary" />
    </template>
    <label class="flex w-fit items-center gap-2 text-sm font-bold">
      <input
        class="gitkut-focus h-4 w-4 accent-gitkut-primary"
        v-model="box"
        type="checkbox"
        :disabled="saving"
        @change="$emit('setShown', ($event.target as HTMLInputElement).checked)"
      />
      {{ t("readmeSetup.show") }}
    </label>
    <p v-if="error" class="mt-2 text-sm text-gitkut-primaryDark" role="alert">
      {{ error }}
    </p>
    <p class="mt-2 text-sm leading-6 text-gitkut-muted" role="status">
      {{
        !shown
          ? t("readmeSetup.off")
          : exists
            ? t("readmeSetup.exists")
            : t("readmeSetup.body")
      }}
    </p>
    <p v-if="shown" class="mt-1 text-xs text-gitkut-muted">
      {{ t("readmeSetup.delay") }}
    </p>
    <div v-if="shown" class="mt-3">
      <RetroButton
        variant="secondary"
        size="sm"
        :href="exists ? readmeRepoUrl(username) : NEW_README_REPO_URL"
        target="_blank"
        rel="noreferrer"
      >
        <ExternalLink class="h-4 w-4" />
        {{ exists ? t("readmeSetup.edit") : t("readmeSetup.create") }}
      </RetroButton>
    </div>
  </RetroCard>
</template>
