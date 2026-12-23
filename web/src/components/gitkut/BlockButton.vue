<script setup lang="ts">
import { Ban } from "lucide-vue-next";
import { ref } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { FriendshipControl } from "../../types/gitkut";
import RetroButton from "../retro/RetroButton.vue";

// Kept small on purpose: it has to be findable, not inviting. Undoing it is in
// FriendshipButton, which shows where two people stand.
const props = defineProps<{ control: FriendshipControl; name: string }>();

const { t } = useGitkutI18n();
const confirming = ref(false);

async function block() {
  await props.control.block(true);
  confirming.value = false;
}
</script>

<template>
  <div v-if="control.relation !== 'blocked'">
    <div
      v-if="confirming"
      class="space-y-2 rounded-lg border border-gitkut-line bg-white p-3 text-center"
    >
      <p class="text-xs font-bold text-gitkut-ink">
        {{ t("block.confirm", { name }) }}
      </p>
      <p class="text-xs text-gitkut-muted">{{ t("block.explain") }}</p>
      <div class="flex justify-center gap-2">
        <RetroButton size="sm" :disabled="control.busy" @click="block">
          {{ t("block.yes") }}
        </RetroButton>
        <RetroButton
          variant="ghost"
          size="sm"
          :disabled="control.busy"
          @click="confirming = false"
        >
          {{ t("block.no") }}
        </RetroButton>
      </div>
    </div>
    <p v-else class="text-center">
      <button
        class="gitkut-focus inline-flex items-center gap-1 rounded text-xs font-bold text-gitkut-muted hover:text-gitkut-primary hover:underline"
        type="button"
        @click="confirming = true"
      >
        <Ban class="h-3.5 w-3.5" />
        {{ t("block.action") }}
      </button>
    </p>
  </div>
</template>
