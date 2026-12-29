<script setup lang="ts">
import { ExternalLink } from "lucide-vue-next";
import { useGitkutI18n } from "../../i18n";

// Opens the site of a project, which its owner wrote on GitHub.
defineProps<{ href: string; name: string }>();

const { t } = useGitkutI18n();
</script>

<template>
  <a
    class="gitkut-focus inline-flex min-h-7 items-center gap-1 rounded-lg border border-gitkut-pink bg-white px-2.5 font-mono text-[11px] font-bold text-gitkut-primary shadow-sm hover:bg-gitkut-pinkSoft"
    :href="href"
    :title="href"
    :aria-label="t('repos.openSiteOf', { name })"
    target="_blank"
    rel="ugc nofollow noopener noreferrer"
  >
    <ExternalLink class="h-3.5 w-3.5" aria-hidden="true" />
    {{ t("repos.openSite") }}
  </a>
</template>
