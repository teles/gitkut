<script setup lang="ts">
import { ArrowLeft, Lock, ScrollText } from "lucide-vue-next";
import { computed, useId } from "vue";
import { useGitkutI18n } from "../../i18n";
import type {
  FriendshipControl,
  FriendshipFailure,
  GitkutMe,
  GitkutProfile,
  GitkutScrapPage,
  GitkutUser,
  ScrapActions,
  WhoCanWrite,
} from "../../types/gitkut";
import { canWriteOnScrapbook, mayWriteIsUnknown } from "../../utils/friends";
import { getDisplayName } from "../../utils/gitkutDisplay";
import { useSettingControl } from "../../utils/settingControl";
import RetroAvatar from "../retro/RetroAvatar.vue";
import RetroCard from "../retro/RetroCard.vue";
import FriendshipButton from "./FriendshipButton.vue";
import FriendshipFailedNote from "./FriendshipFailedNote.vue";
import GitkutTopbar from "./GitkutTopbar.vue";
import ScrapComposer from "./ScrapComposer.vue";
import ReportedNote from "./ReportedNote.vue";
import ScrapList from "./ScrapList.vue";
import ScrapPagination from "./ScrapPagination.vue";
import SilkIcon from "./SilkIcon.vue";
import EmptyNote from "./EmptyNote.vue";
import GitkutFooter from "./GitkutFooter.vue";

const props = withDefaults(
  defineProps<{
    /** Whose scrapbook this is. */
    user: GitkutUser;
    profile: GitkutProfile;
    /** One page of scraps, or null when they could not be loaded. */
    scraps: GitkutScrapPage | null;
    /** The signed-in person, if any. */
    me?: GitkutMe | null;
    /**
     * When the owner last opened this page, to mark what arrived since. Pass
     * it only when the owner is the one looking.
     */
    seenAt?: string | null;
    /** How many scraps were new for the owner when they opened the page. */
    newCount?: number;
    actions?: ScrapActions;
    posting?: boolean;
    postError?: string;
    /** The viewer has just reported a scrap. */
    reported?: boolean;
    loading?: boolean;
    /** Who may write here; the profile's setting unless the owner just changed it. */
    whoCanWrite?: WhoCanWrite;
    /** The viewer's friendship with the owner, when they are not the owner. */
    friendship?: FriendshipControl | null;
    /** That friendship could not be looked up, which is not "not friends". */
    friendshipFailure?: FriendshipFailure | null;
    savingSetting?: boolean;
    settingError?: string;
  }>(),
  {
    me: null,
    whoCanWrite: "anyone",
    friendship: null,
    friendshipFailure: null,
    savingSetting: false,
    settingError: "",
    seenAt: undefined,
    newCount: 0,
    actions: () => ({}),
    posting: false,
    postError: "",
    reported: false,
    loading: false,
  },
);

defineEmits<{
  post: [message: string, done: (posted: boolean) => void];
  login: [];
  logout: [];
  setWhoCanWrite: [value: WhoCanWrite];
}>();

const { t } = useGitkutI18n();

const name = computed(() => props.profile.displayName || getDisplayName(props.user));
const isOwner = computed(
  () => props.me?.username.toLowerCase() === props.user.username.toLowerCase(),
);
const canWrite = computed(() =>
  canWriteOnScrapbook(
    props.whoCanWrite,
    isOwner.value ? "self" : (props.friendship?.relation ?? null),
  ),
);
const mayWriteUnknown = computed(() =>
  mayWriteIsUnknown(props.whoCanWrite, Boolean(props.friendshipFailure)),
);
const settingName = useId();
// The option as clicked while it is saved; back as it was if that fails.
const chosen = useSettingControl(
  () => props.whoCanWrite,
  () => props.savingSetting,
);
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar
      :me="me"
      :loading="loading"
      :current="isOwner ? 'scrapbook' : null"
      @login="$emit('login')"
      @logout="$emit('logout')"
    />

    <main
      class="mx-auto w-full grid max-w-gitkut grid-cols-1 gap-4 px-4 py-5 md:px-6 lg:grid-cols-12"
    >
      <aside class="order-2 space-y-4 lg:order-1 lg:col-span-3">
        <RetroCard>
          <div class="flex flex-col items-center text-center">
            <RetroAvatar
              :src="user.avatarUrl"
              :alt="t('profile.avatarAlt', { name })"
              :name="name"
              size="md"
            />
            <p class="mt-3 text-lg font-bold leading-6 text-gitkut-ink">{{ name }}</p>
            <p class="text-sm text-gitkut-muted">@{{ user.username }}</p>
            <a
              class="mt-3 inline-flex items-center gap-1 text-sm font-bold text-gitkut-primary hover:underline"
              :href="`/${profile.slug}`"
            >
              <ArrowLeft class="h-4 w-4" />
              {{ t("scrapbook.backToProfile", { name }) }}
            </a>
          </div>
        </RetroCard>

        <RetroCard :title="t('scrapbook.rules.title')">
          <template #icon>
            <ScrollText class="h-5 w-5 text-gitkut-primary" />
          </template>
          <ul class="list-disc space-y-2 pl-5 text-sm leading-5 text-gitkut-muted">
            <li>{{ t("scrapbook.rules.public") }}</li>
            <li>{{ t("scrapbook.rules.delete") }}</li>
            <li>{{ t("scrapbook.rules.readme") }}</li>
            <li>{{ t("scrapbook.rules.order") }}</li>
            <li v-if="whoCanWrite === 'friends'">
              {{ t("scrapbook.rules.friendsOnly", { name }) }}
            </li>
          </ul>
        </RetroCard>

        <RetroCard v-if="isOwner" :title="t('scrapbook.who.title')">
          <template #icon>
            <Lock class="h-5 w-5 text-gitkut-primary" />
          </template>
          <fieldset :disabled="savingSetting">
            <legend class="sr-only">{{ t("scrapbook.who.title") }}</legend>
            <label
              v-for="option in ['anyone', 'friends'] as const"
              :key="option"
              class="flex cursor-pointer items-start gap-2 py-1 text-sm text-gitkut-ink"
            >
              <input
                v-model="chosen"
                class="mt-1 accent-gitkut-primary"
                type="radio"
                :name="settingName"
                :value="option"
                @change="$emit('setWhoCanWrite', option)"
              />
              <span>{{ t(`scrapbook.who.${option}`) }}</span>
            </label>
          </fieldset>
          <p class="mt-2 text-xs text-gitkut-muted" aria-live="polite">
            {{ savingSetting ? t("scrapbook.who.saving") : t("scrapbook.who.hint") }}
          </p>
          <p
            v-if="settingError"
            class="mt-1 text-xs text-gitkut-primaryDark"
            role="alert"
          >
            {{ settingError }}
          </p>
        </RetroCard>
      </aside>

      <section class="order-1 lg:order-2 lg:col-span-9">
        <RetroCard>
          <template #icon>
            <SilkIcon name="comments" />
          </template>
          <template #header>
            <div class="min-w-0 flex-1">
              <p
                class="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-gitkut-muted"
              >
                {{ t("scrapbook.newestFirst") }}
              </p>
              <h1 class="break-words text-[19px] font-bold leading-6 text-gitkut-ink">
                {{ t("scrapbook.title", { name }) }}
              </h1>
            </div>
          </template>

          <p
            v-if="isOwner && newCount > 0"
            class="mb-4 inline-block rounded-full bg-gitkut-pinkSoft px-3 py-1 text-xs font-bold text-gitkut-primaryDark"
          >
            {{ t("scrapbook.newSinceVisit", { count: newCount }) }}
          </p>

          <div
            v-if="me && friendship?.relation === 'blocked'"
            class="rounded-lg border border-gitkut-line bg-gitkut-cardSoft p-4 text-sm text-gitkut-muted"
          >
            <p class="font-bold">{{ t("block.blocked") }}</p>
            <p class="mt-1">{{ t("block.cannotWrite") }}</p>
          </div>
          <FriendshipFailedNote
            v-else-if="me && friendshipFailure && mayWriteUnknown"
            :failure="friendshipFailure"
            :name="name"
          />
          <div
            v-else-if="me && !canWrite"
            class="rounded-lg border border-gitkut-yellowLine bg-gitkut-yellow p-4 text-sm text-[#554245] shadow-inset"
          >
            <p class="font-bold">{{ t("scraps.friendsOnly", { name }) }}</p>
            <p class="mt-1">{{ t("scraps.friendsOnly.hint") }}</p>
            <div v-if="friendship" class="mt-3 max-w-xs">
              <FriendshipButton :control="friendship" signed-in :name="name" />
            </div>
          </div>
          <ScrapComposer
            v-else
            :signed-in="Boolean(me)"
            :busy="posting"
            :error="postError"
            :note="isOwner ? '' : t('scraps.readme.note')"
            :placeholder="
              isOwner
                ? t('scraps.placeholderOwn')
                : t('scraps.placeholder', { username: user.username })
            "
            @submit="(message, done) => $emit('post', message, done)"
            @login="$emit('login')"
          />

          <div class="mt-5">
            <ReportedNote v-if="reported" />
            <p
              v-if="!scraps"
              class="rounded-lg border border-dashed border-gitkut-line p-4 text-sm text-gitkut-muted"
              role="alert"
            >
              {{ t("scraps.loadError") }}
            </p>

            <template v-else-if="scraps.scraps.length">
              <ScrapList
                :scraps="scraps.scraps"
                :owner-username="user.username"
                :viewer="me"
                :seen-at="isOwner ? seenAt : undefined"
                :actions="actions"
              />
              <div class="mt-5">
                <ScrapPagination
                  :slug="profile.slug"
                  :page="scraps.page"
                  :page-size="scraps.pageSize"
                  :total="scraps.total"
                />
              </div>
            </template>

            <template v-else>
              <EmptyNote icon="comments">{{ t("scraps.empty") }}</EmptyNote>
              <!-- A page past the last one: still offer the way back. -->
              <div v-if="scraps.total > 0" class="mt-5">
                <ScrapPagination
                  :slug="profile.slug"
                  :page="scraps.page"
                  :page-size="scraps.pageSize"
                  :total="scraps.total"
                />
              </div>
            </template>
          </div>
        </RetroCard>
      </section>
    </main>
    <GitkutFooter />
  </div>
</template>
