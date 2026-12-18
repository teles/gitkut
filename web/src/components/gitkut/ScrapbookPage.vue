<script setup lang="ts">
import { ArrowLeft, ScrollText, StickyNote } from "lucide-vue-next";
import { computed } from "vue";
import { useGitkutI18n } from "../../i18n";
import type {
  GitkutMe,
  GitkutProfile,
  GitkutScrapPage,
  GitkutUser,
  ScrapActions,
} from "../../types/gitkut";
import { getDisplayName } from "../../utils/gitkutDisplay";
import RetroAvatar from "../retro/RetroAvatar.vue";
import RetroCard from "../retro/RetroCard.vue";
import GitkutTopbar from "./GitkutTopbar.vue";
import ScrapComposer from "./ScrapComposer.vue";
import ScrapList from "./ScrapList.vue";
import ScrapPagination from "./ScrapPagination.vue";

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
    loading?: boolean;
  }>(),
  {
    me: null,
    seenAt: undefined,
    newCount: 0,
    actions: () => ({}),
    posting: false,
    postError: "",
    loading: false,
  },
);

defineEmits<{
  post: [message: string, done: (posted: boolean) => void];
  login: [];
  logout: [];
}>();

const { t } = useGitkutI18n();

const name = computed(() => props.profile.displayName || getDisplayName(props.user));
const isOwner = computed(
  () => props.me?.username.toLowerCase() === props.user.username.toLowerCase(),
);
</script>

<template>
  <div class="min-h-screen bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar
      :me="me"
      :loading="loading"
      :current="isOwner ? 'scrapbook' : null"
      @login="$emit('login')"
      @logout="$emit('logout')"
    />

    <main
      class="mx-auto grid max-w-gitkut grid-cols-1 gap-4 px-4 py-5 md:px-6 lg:grid-cols-12"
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
            <li>{{ t("scrapbook.rules.order") }}</li>
          </ul>
        </RetroCard>
      </aside>

      <section class="order-1 lg:order-2 lg:col-span-9">
        <RetroCard>
          <template #icon>
            <StickyNote class="h-5 w-5 text-gitkut-primary" />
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

          <ScrapComposer
            :signed-in="Boolean(me)"
            :busy="posting"
            :error="postError"
            :placeholder="
              isOwner
                ? t('scraps.placeholderOwn')
                : t('scraps.placeholder', { username: user.username })
            "
            @submit="(message, done) => $emit('post', message, done)"
            @login="$emit('login')"
          />

          <div class="mt-5">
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
              <p
                class="rounded-lg border border-dashed border-gitkut-line p-4 text-sm text-gitkut-muted"
              >
                {{ t("scraps.empty") }}
              </p>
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
  </div>
</template>
