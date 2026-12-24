<script setup lang="ts">
import {
  Ban,
  Check,
  Clock,
  LogIn,
  RotateCcw,
  UserMinus,
  UserPlus,
} from "lucide-vue-next";
import { ref } from "vue";
import { useGitkutI18n } from "../../i18n";
import type { FriendshipControl, FriendshipFailure } from "../../types/gitkut";
import { formatGitkutDate } from "../../utils/gitkutDisplay";
import RetroButton from "../retro/RetroButton.vue";

const props = withDefaults(
  defineProps<{
    /** Null when nobody is signed in, or when the page is the viewer's own. */
    control?: FriendshipControl | null;
    /** The friendship could not be looked up: says so, and offers to ask again. */
    failure?: FriendshipFailure | null;
    signedIn?: boolean;
    /** The other person's name, for the sentences around the buttons. */
    name: string;
  }>(),
  {
    control: null,
    failure: null,
    signedIn: false,
  },
);

defineEmits<{ login: [] }>();

const { t, locale } = useGitkutI18n();
const confirmingRemove = ref(false);

async function remove() {
  await props.control?.undo();
  confirmingRemove.value = false;
}
</script>

<template>
  <div v-if="!signedIn" class="space-y-2">
    <RetroButton block @click="$emit('login')">
      <LogIn class="h-4 w-4" />
      {{ t("friendship.signInToAdd") }}
    </RetroButton>
  </div>

  <div v-else-if="failure" class="space-y-2">
    <p class="text-center text-sm text-gitkut-primaryDark" role="alert">
      {{ t("friendship.loadError", { name }) }}
    </p>
    <RetroButton
      variant="ghost"
      block
      :disabled="failure.busy"
      @click="failure.retry()"
    >
      <RotateCcw class="h-4 w-4" />
      {{ failure.busy ? t("friendship.working") : t("home.error.retry") }}
    </RetroButton>
  </div>

  <div v-else-if="control" class="space-y-2" aria-live="polite">
    <template v-if="control.relation === 'none'">
      <RetroButton block :disabled="control.busy" @click="control.add()">
        <UserPlus class="h-4 w-4" />
        {{ control.busy ? t("friendship.working") : t("friendship.add") }}
      </RetroButton>
    </template>

    <template v-else-if="control.relation === 'sent'">
      <p
        class="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-gitkut-line bg-gitkut-cardSoft px-4 font-mono text-xs font-bold uppercase tracking-[0.04em] text-gitkut-muted"
      >
        <Clock class="h-4 w-4" />
        {{ t("friendship.sent") }}
      </p>
      <p class="text-center text-xs text-gitkut-muted">
        {{ t("friendship.sent.hint", { name }) }}
        <button
          class="gitkut-focus font-bold text-gitkut-primary hover:underline"
          type="button"
          :disabled="control.busy"
          @click="control.undo()"
        >
          {{ t("friendship.cancel") }}
        </button>
      </p>
    </template>

    <template v-else-if="control.relation === 'received'">
      <p class="text-center text-sm font-bold text-gitkut-ink">
        {{ t("friendship.received", { name }) }}
      </p>
      <div class="grid grid-cols-2 gap-2">
        <RetroButton :disabled="control.busy" @click="control.add()">
          <Check class="h-4 w-4" />
          {{ t("friendship.accept") }}
        </RetroButton>
        <RetroButton variant="ghost" :disabled="control.busy" @click="control.undo()">
          {{ t("friendship.ignore") }}
        </RetroButton>
      </div>
      <p class="text-center text-xs text-gitkut-muted">
        {{ t("friendship.ignore.hint") }}
      </p>
    </template>

    <template v-else-if="control.relation === 'friends'">
      <p
        class="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-gitkut-pink bg-gitkut-pinkSoft px-4 font-mono text-xs font-bold uppercase tracking-[0.04em] text-gitkut-primaryDark"
      >
        <Check class="h-4 w-4" />
        {{ t("friendship.friends") }}
      </p>
      <p v-if="control.since" class="text-center text-xs text-gitkut-muted">
        {{ t("friendship.since", { date: formatGitkutDate(control.since, locale) }) }}
      </p>

      <div
        v-if="confirmingRemove"
        class="space-y-2 rounded-lg border border-gitkut-line bg-white p-3 text-center"
      >
        <p class="text-xs text-gitkut-ink">
          {{ t("friendship.remove.confirm", { name }) }}
        </p>
        <div class="flex justify-center gap-2">
          <RetroButton size="sm" :disabled="control.busy" @click="remove">
            {{ t("friendship.remove.yes") }}
          </RetroButton>
          <RetroButton
            variant="ghost"
            size="sm"
            :disabled="control.busy"
            @click="confirmingRemove = false"
          >
            {{ t("friendship.remove.keep") }}
          </RetroButton>
        </div>
      </div>
      <p v-else class="text-center">
        <button
          class="gitkut-focus inline-flex items-center gap-1 text-xs font-bold text-gitkut-muted hover:text-gitkut-primary hover:underline"
          type="button"
          @click="confirmingRemove = true"
        >
          <UserMinus class="h-3.5 w-3.5" />
          {{ t("friendship.remove") }}
        </button>
      </p>
    </template>

    <template v-else-if="control.relation === 'blocked'">
      <p
        class="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-gitkut-line bg-gitkut-cardSoft px-4 text-center font-mono text-xs font-bold uppercase tracking-[0.04em] text-gitkut-muted"
      >
        <Ban class="h-4 w-4" />
        {{ t("block.blocked") }}
      </p>
      <p class="text-center text-xs text-gitkut-muted">
        {{ t("block.explain") }}
        <button
          class="gitkut-focus font-bold text-gitkut-primary hover:underline"
          type="button"
          :disabled="control.busy"
          @click="control.block(false)"
        >
          {{ t("block.undo") }}
        </button>
      </p>
    </template>

    <p
      v-if="control.error"
      class="text-center text-sm text-gitkut-primaryDark"
      role="alert"
    >
      {{ control.error }}
    </p>
  </div>
</template>
