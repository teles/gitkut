<script setup lang="ts">
import { useGitkutI18n } from "../../i18n";
import CopyButton from "./CopyButton.vue";

const props = defineProps<{
  /** The path to copy, such as /teles. The site's address is added to it. */
  path: string;
  block?: boolean;
}>();

const { t } = useGitkutI18n();
const address = () => `${window.location.origin}${props.path}`;
</script>

<template>
  <CopyButton
    :text="address"
    :label="t('profile.copyLink')"
    :copied-label="t('profile.linkCopied')"
    :block="block"
  />
</template>
