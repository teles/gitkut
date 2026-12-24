<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import { BLOG_PATH } from "../../utils/blog";
import { PRIVACY_PATH } from "../../utils/privacy";

const { t } = useGitkutI18n();
</script>

<template>
  <footer class="mt-auto border-t border-gitkut-line bg-gitkut-cardSoft">
    <div
      class="mx-auto flex max-w-gitkut flex-col items-center justify-between gap-2 px-6 py-6 text-center text-sm text-gitkut-muted md:flex-row"
    >
      <span>&copy; 2026 Gitkut &mdash; {{ t("slogan") }}</span>
      <span class="flex gap-4 font-bold">
        <a class="hover:text-gitkut-primary hover:underline" :href="BLOG_PATH">Blog</a>
        <a class="hover:text-gitkut-primary hover:underline" :href="PRIVACY_PATH">
          {{ t("privacy.title") }}
        </a>
      </span>
      <!-- The license of the icons asks for this credit. -->
      <span class="text-xs">
        {{ t("footer.icons") }}
        <a
          class="hover:text-gitkut-primary hover:underline"
          href="https://github.com/markjames/famfamfam-silk-icons"
          target="_blank"
          rel="noreferrer"
          >Silk, Mark James</a
        >
        /
        <a
          class="hover:text-gitkut-primary hover:underline"
          href="https://github.com/nismo-camassia/famfamfam-silk-svg"
          target="_blank"
          rel="noreferrer"
          >nismo-camassia</a
        >
        (<a
          class="hover:text-gitkut-primary hover:underline"
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          rel="noreferrer"
          >CC BY 4.0</a
        >)
      </span>
    </div>
  </footer>
</template>
