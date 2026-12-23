<script setup lang="ts">
import { ArrowLeft } from "lucide-vue-next";
import { computed } from "vue";
import { useGitkutI18n } from "../../i18n";
import type {
  GitkutFriendPage,
  GitkutMe,
  GitkutProfile,
  GitkutUser,
} from "../../types/gitkut";
import { friendsPath } from "../../utils/friends";
import { getDisplayName } from "../../utils/gitkutDisplay";
import RetroAvatar from "../retro/RetroAvatar.vue";
import RetroCard from "../retro/RetroCard.vue";
import FriendRow from "./FriendRow.vue";
import GitkutTopbar from "./GitkutTopbar.vue";
import ScrapPagination from "./ScrapPagination.vue";
import SilkIcon from "./SilkIcon.vue";
import EmptyNote from "./EmptyNote.vue";
import GitkutFooter from "./GitkutFooter.vue";

const props = withDefaults(
  defineProps<{
    user: GitkutUser;
    profile: GitkutProfile;
    /** One page of friends, or null when they could not be loaded. */
    friends: GitkutFriendPage | null;
    me?: GitkutMe | null;
    loading?: boolean;
  }>(),
  {
    me: null,
    loading: false,
  },
);

defineEmits<{ login: []; logout: [] }>();

const { t } = useGitkutI18n();

const name = computed(() => props.profile.displayName || getDisplayName(props.user));
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar
      :me="me"
      :loading="loading"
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
      </aside>

      <section class="order-1 lg:order-2 lg:col-span-9">
        <RetroCard>
          <template #icon>
            <SilkIcon name="group" />
          </template>
          <template #header>
            <div class="min-w-0 flex-1">
              <p
                class="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-gitkut-muted"
              >
                {{ t("friends.aToZ") }}
              </p>
              <h1 class="break-words text-[19px] font-bold leading-6 text-gitkut-ink">
                {{ t("friends.ofPerson", { name }) }}
                <span v-if="friends" class="text-gitkut-muted"
                  >({{ friends.total }})</span
                >
              </h1>
            </div>
          </template>

          <p
            v-if="!friends"
            class="rounded-lg border border-dashed border-gitkut-line p-4 text-sm text-gitkut-muted"
            role="alert"
          >
            {{ t("friends.loadError") }}
          </p>

          <template v-else-if="friends.friends.length">
            <ul class="grid grid-cols-1 gap-2 md:grid-cols-2">
              <li v-for="friend in friends.friends" :key="friend.username">
                <FriendRow :friend="friend" :scrap-link="Boolean(me)" />
              </li>
            </ul>
          </template>

          <EmptyNote v-else icon="group">{{ t("friends.empty") }}</EmptyNote>

          <div v-if="friends && friends.total > 0" class="mt-4">
            <ScrapPagination
              :slug="profile.slug"
              :page="friends.page"
              :page-size="friends.pageSize"
              :total="friends.total"
              :path-for="friendsPath"
            />
          </div>
        </RetroCard>
      </section>
    </main>
    <GitkutFooter />
  </div>
</template>
