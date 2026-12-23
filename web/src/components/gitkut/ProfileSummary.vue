<script setup lang="ts">
import { Code2 } from "lucide-vue-next";
import { useGitkutI18n } from "../../i18n";
import RetroAvatar from "../retro/RetroAvatar.vue";
import SilkIcon from "./SilkIcon.vue";

// Who someone is at a glance. The profile card and the preview on the edit
// page both use it, so the preview cannot drift from the real thing.
defineProps<{
  name: string;
  username: string;
  avatarUrl: string;
  mood: string;
  currentlyHackingOn: string;
  /** The preview is not the title of its page. */
  preview?: boolean;
}>();

const { t } = useGitkutI18n();
</script>

<template>
  <div class="flex flex-col items-center text-center">
    <RetroAvatar
      :src="avatarUrl"
      :alt="t('profile.avatarAlt', { name })"
      :name="name"
      size="lg"
    />

    <component
      :is="preview ? 'p' : 'h1'"
      class="mt-5 max-w-full break-words text-2xl font-bold leading-7 text-gitkut-ink"
    >
      {{ name }}
    </component>
    <a
      :href="`https://github.com/${username}`"
      target="_blank"
      rel="noreferrer"
      class="mt-1 text-sm font-medium text-gitkut-muted hover:text-gitkut-primary hover:underline"
    >
      @{{ username }}
    </a>

    <p
      v-if="mood"
      class="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-gitkut-yellowLine bg-gitkut-yellow p-3 text-sm font-bold text-[#554245] shadow-inset"
    >
      <SilkIcon name="smile" />
      <span class="min-w-0 break-words">{{ t("profile.mood", { mood }) }}</span>
    </p>

    <p
      v-if="currentlyHackingOn"
      class="mt-3 flex w-full items-start gap-2 text-left text-sm text-gitkut-muted"
    >
      <Code2 class="mt-0.5 h-4 w-4 shrink-0" />
      <span class="min-w-0 break-words">
        {{ t("profile.hackingOn", { project: currentlyHackingOn }) }}
      </span>
    </p>
  </div>
</template>
