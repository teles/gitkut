<script setup lang="ts">
import { Check, Clock, Github, Info, UserPlus } from "lucide-vue-next";
import { computed, reactive } from "vue";
import { useGitkutI18n } from "../../i18n";
import type {
  FriendRelation,
  GitkutFriend,
  GitkutFriendPage,
  GitkutFriendRequest,
  GitkutFriendSuggestions,
  GitkutMe,
  SuggestionReason,
} from "../../types/gitkut";
import { myFriendsPath } from "../../utils/friends";
import { formatGitkutDate } from "../../utils/gitkutDisplay";
import RetroButton from "../retro/RetroButton.vue";
import RetroCard from "../retro/RetroCard.vue";
import CopyLinkButton from "./CopyLinkButton.vue";
import FriendRow from "./FriendRow.vue";
import GitkutTopbar from "./GitkutTopbar.vue";
import ScrapPagination from "./ScrapPagination.vue";
import SilkIcon from "./SilkIcon.vue";
import EmptyNote from "./EmptyNote.vue";
import GitkutFooter from "./GitkutFooter.vue";

/** Resolves to where the two people stand afterwards, or to a message. */
export type PersonAction = (
  friend: GitkutFriend,
) => Promise<{ relation?: FriendRelation; error?: string }>;

const props = withDefaults(
  defineProps<{
    me: GitkutMe;
    /** Requests waiting for an answer, or null when they could not be loaded. */
    requests: GitkutFriendRequest[] | null;
    /** Null while they load, or when they could not be loaded. */
    suggestions: GitkutFriendSuggestions | null;
    /** The suggestions could not be loaded. */
    suggestionsFailed?: boolean;
    friends: GitkutFriendPage | null;
    accept: PersonAction;
    ignore: PersonAction;
    add: PersonAction;
    loading?: boolean;
  }>(),
  {
    suggestionsFailed: false,
    loading: false,
  },
);

defineEmits<{ logout: [] }>();

const { t, locale } = useGitkutI18n();

// What happened to each person on this visit, by username.
const outcome = reactive<Record<string, FriendRelation | "ignored">>({});
const busy = reactive<Record<string, boolean>>({});
const errors = reactive<Record<string, string>>({});

async function run(
  friend: GitkutFriend,
  action: PersonAction,
  ignored = false,
): Promise<void> {
  busy[friend.username] = true;
  errors[friend.username] = "";

  const result = await action(friend);

  busy[friend.username] = false;

  if (result.error) {
    errors[friend.username] = result.error;

    return;
  }

  outcome[friend.username] = ignored ? "ignored" : (result.relation ?? "none");
}

const visibleRequests = computed(
  () =>
    props.requests?.filter((request) => outcome[request.username] !== "ignored") ?? [],
);
const openRequests = computed(
  () => visibleRequests.value.filter((request) => !outcome[request.username]).length,
);

const reasonKey: Record<SuggestionReason, `friendsPage.reason.${SuggestionReason}`> = {
  mutual: "friendsPage.reason.mutual",
  following: "friendsPage.reason.following",
  follower: "friendsPage.reason.follower",
};
</script>

<template>
  <div class="flex min-h-screen flex-col bg-gitkut-bg text-gitkut-ink">
    <GitkutTopbar
      :me="me"
      :loading="loading"
      current="friends"
      @logout="$emit('logout')"
    />

    <main
      class="mx-auto w-full grid max-w-gitkut grid-cols-1 gap-4 px-4 py-5 md:px-6 lg:grid-cols-12"
    >
      <section class="space-y-4 lg:col-span-9">
        <RetroCard :title="t('friendsPage.requests', { count: openRequests })">
          <template #icon>
            <SilkIcon name="group" />
          </template>

          <p
            v-if="!requests"
            class="rounded-lg border border-dashed border-gitkut-line p-4 text-sm text-gitkut-muted"
            role="alert"
          >
            {{ t("friends.loadError") }}
          </p>

          <ul v-else-if="visibleRequests.length" class="space-y-2">
            <li v-for="request in visibleRequests" :key="request.username">
              <FriendRow
                :friend="request"
                :note="
                  [
                    t('friendsPage.requests.asked', {
                      date: formatGitkutDate(request.createdAt, locale),
                    }),
                    request.friendsInCommon > 0
                      ? t('friendsPage.requests.inCommon', {
                          count: request.friendsInCommon,
                        })
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')
                "
                :scrap-link="outcome[request.username] === 'friends'"
              >
                <span
                  v-if="outcome[request.username] === 'friends'"
                  class="inline-flex items-center gap-1 rounded-full bg-gitkut-pinkSoft px-3 py-1 text-xs font-bold text-gitkut-primaryDark"
                >
                  <Check class="h-3.5 w-3.5" />
                  {{ t("friendship.friends") }}
                </span>
                <template v-else-if="request.slug">
                  <RetroButton
                    size="sm"
                    :disabled="busy[request.username]"
                    @click="run(request, accept)"
                  >
                    {{ t("friendship.accept") }}
                  </RetroButton>
                  <RetroButton
                    variant="ghost"
                    size="sm"
                    :disabled="busy[request.username]"
                    @click="run(request, ignore, true)"
                  >
                    {{ t("friendship.ignore") }}
                  </RetroButton>
                </template>
                <p
                  v-if="errors[request.username]"
                  class="w-full text-xs text-gitkut-primaryDark"
                  role="alert"
                >
                  {{ errors[request.username] }}
                </p>
              </FriendRow>
            </li>
          </ul>

          <p
            v-else
            class="rounded-lg border border-dashed border-gitkut-line p-4 text-sm text-gitkut-muted"
          >
            {{ t("friendsPage.requests.empty") }}
          </p>

          <p v-if="visibleRequests.length" class="mt-3 text-xs text-gitkut-muted">
            {{ t("friendship.ignore.hint") }}
          </p>
        </RetroCard>

        <RetroCard :title="t('friendsPage.suggestions')">
          <template #icon>
            <Github class="h-5 w-5 text-gitkut-primary" />
          </template>

          <p class="mb-3 text-sm text-gitkut-muted">
            {{ t("friendsPage.suggestions.hint") }}
          </p>

          <p
            v-if="!suggestions && !suggestionsFailed"
            class="rounded-lg border border-dashed border-gitkut-line p-4 text-sm text-gitkut-muted"
            aria-live="polite"
          >
            {{ t("friendsPage.suggestions.loading") }}
          </p>

          <p
            v-else-if="!suggestions || suggestions.unavailable"
            class="rounded-lg border border-dashed border-gitkut-line p-4 text-sm text-gitkut-muted"
            role="alert"
          >
            {{ t("friendsPage.suggestions.unavailable") }}
          </p>

          <ul
            v-else-if="suggestions.suggestions.length"
            class="grid grid-cols-1 gap-2 md:grid-cols-2"
          >
            <li v-for="person in suggestions.suggestions" :key="person.username">
              <FriendRow :friend="person" :note="t(reasonKey[person.reason])">
                <span
                  v-if="outcome[person.username] === 'sent'"
                  class="inline-flex items-center gap-1 text-xs font-bold text-gitkut-muted"
                >
                  <Clock class="h-3.5 w-3.5" />
                  {{ t("friendship.sent") }}
                </span>
                <span
                  v-else-if="outcome[person.username] === 'friends'"
                  class="inline-flex items-center gap-1 text-xs font-bold text-gitkut-primaryDark"
                >
                  <Check class="h-3.5 w-3.5" />
                  {{ t("friendship.friends") }}
                </span>
                <RetroButton
                  v-else-if="person.slug"
                  variant="secondary"
                  size="sm"
                  :disabled="busy[person.username]"
                  @click="run(person, add)"
                >
                  <UserPlus class="h-4 w-4" />
                  {{ t("friendship.add") }}
                </RetroButton>
                <p
                  v-if="errors[person.username]"
                  class="w-full text-xs text-gitkut-primaryDark"
                  role="alert"
                >
                  {{ errors[person.username] }}
                </p>
              </FriendRow>
            </li>
          </ul>

          <p
            v-else
            class="rounded-lg border border-dashed border-gitkut-line p-4 text-sm text-gitkut-muted"
          >
            {{ t("friendsPage.suggestions.empty") }}
          </p>
        </RetroCard>

        <RetroCard :title="t('friendsPage.mine', { count: friends?.total ?? 0 })">
          <template #icon>
            <SilkIcon name="group" />
          </template>
          <template v-if="friends?.total" #actions>
            <span class="font-mono text-[11px] font-bold text-gitkut-muted">
              {{ t("friends.aToZ") }}
            </span>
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
                <FriendRow :friend="friend" scrap-link />
              </li>
            </ul>
            <div class="mt-4">
              <ScrapPagination
                :slug="me.slug"
                :page="friends.page"
                :page-size="friends.pageSize"
                :total="friends.total"
                :path-for="myFriendsPath"
              />
            </div>
          </template>

          <EmptyNote v-else icon="group">{{ t("friendsPage.mine.empty") }}</EmptyNote>
        </RetroCard>
      </section>

      <aside class="space-y-4 lg:col-span-3">
        <RetroCard :title="t('friendsPage.how.title')">
          <template #icon>
            <Info class="h-5 w-5 text-gitkut-primary" />
          </template>
          <ul class="list-disc space-y-2 pl-5 text-sm leading-5 text-gitkut-muted">
            <li>{{ t("friendsPage.how.both") }}</li>
            <li>{{ t("friendsPage.how.silent") }}</li>
            <li>{{ t("friendsPage.how.public") }}</li>
          </ul>
        </RetroCard>

        <RetroCard
          v-if="suggestions && suggestions.followingNotOnGitkut > 0"
          :title="t('friendsPage.invite.title')"
        >
          <template #icon>
            <Github class="h-5 w-5 text-gitkut-primary" />
          </template>
          <p class="text-sm leading-5 text-gitkut-muted">
            {{
              t("friendsPage.invite.body", { count: suggestions.followingNotOnGitkut })
            }}
          </p>
          <div class="mt-3">
            <CopyLinkButton :path="`/${me.slug}`" block />
          </div>
        </RetroCard>
      </aside>
    </main>
    <GitkutFooter />
  </div>
</template>
