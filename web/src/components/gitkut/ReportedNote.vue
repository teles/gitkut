<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";

const { t } = useGitkutI18n();
</script>

<template>
  <p
    class="mb-4 rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-3 text-sm text-gitkut-muted"
    role="status"
  >
    {{ t("report.done") }}
  </p>
</template>
