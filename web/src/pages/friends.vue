<script setup lang="ts">
import { RotateCcw } from "lucide-vue-next";
import FriendsPage, { type PersonAction } from "../components/gitkut/FriendsPage.vue";
import GitkutNotice from "../components/gitkut/GitkutNotice.vue";
import GitkutProfilePageSkeleton from "../components/gitkut/GitkutProfilePageSkeleton.vue";
import RetroButton from "../components/retro/RetroButton.vue";
import { useGitkutI18n } from "../i18n";
import {
  cancelInvite,
  getFriendRequests,
  getFriendSuggestions,
  getInvites,
  getSentRequests,
  invitePerson,
  removeFriendship,
  requestFriendship,
} from "../services/gitkutApi";
import type {
  FriendRelation,
  GitkutFriend,
  GitkutFriendRequest,
} from "../types/gitkut";
import { friendshipErrorKey } from "../utils/friends";
import { inviteErrorKey } from "../utils/invites";
import { pageFromQuery } from "../utils/scraps";
import { sessionFailed } from "../utils/session";

const { t } = useGitkutI18n();
const route = useRoute();
const page = computed(() => pageFromQuery(route.query.page));
const session = useGitkutSession();
const { me, error: sessionError, pending, signingOut, signIn, signOut } = session;

await session.ready;

// The friends page is the signed-in person's own.
if (!me.value && !sessionError.value) {
  await navigateTo("/", { replace: true });
}

// No answer about who is signed in: say so, instead of a page that never comes.
const loadFailed = computed(() => sessionFailed(me.value, sessionError.value));

const requestHeaders = useRequestHeaders(["cookie"]);

const friendList = useFriendList({
  key: "my-friends",
  slug: () => me.value?.slug ?? "",
  page,
  own: true,
});
const requestsRequest = useAsyncData<GitkutFriendRequest[] | null>(
  "friend-requests",
  () =>
    me.value
      ? getFriendRequests({ apiUrl: session.apiUrl, headers: requestHeaders }).catch(
          () => null,
        )
      : Promise.resolve([]),
);
const sentRequest = useAsyncData("sent-requests", () =>
  me.value
    ? getSentRequests({ apiUrl: session.apiUrl, headers: requestHeaders }).catch(
        () => null,
      )
    : Promise.resolve(null),
);
// Suggestions read who the person follows on GitHub, which can take a moment:
// the browser asks for them once the page is on screen.
const suggestionsRequest = useAsyncData(
  "friend-suggestions",
  () => getFriendSuggestions({ apiUrl: session.apiUrl }),
  { server: false, lazy: true },
);

const invitesRequest = useAsyncData("invites", () =>
  me.value
    ? getInvites({ apiUrl: session.apiUrl, headers: requestHeaders }).catch(() => null)
    : Promise.resolve([]),
);

await Promise.all([friendList.ready, requestsRequest, sentRequest, invitesRequest]);

async function invite(username: string) {
  try {
    const result = await invitePerson(username, session.apiUrl);

    await invitesRequest.refresh();

    return result;
  } catch (cause) {
    return { error: t(inviteErrorKey(cause)) };
  }
}

async function undoInvite(username: string) {
  try {
    await cancelInvite(username, session.apiUrl);
    await invitesRequest.refresh();

    return {};
  } catch (cause) {
    return { error: t(inviteErrorKey(cause)) };
  }
}

function answered(friend: GitkutFriend) {
  const waiting = requestsRequest.data.value?.some(
    (request) => request.username === friend.username,
  );

  if (waiting && me.value) {
    me.value = {
      ...me.value,
      friendRequests: Math.max(0, me.value.friendRequests - 1),
    };
  }
}

function action(
  change: (
    slug: string,
    apiUrl: string,
  ) => Promise<{ relation: FriendRelation; since: string | null }>,
): PersonAction {
  return async (friend) => {
    if (!friend.slug) {
      return { error: t("friendship.error.generic") };
    }

    try {
      const { relation } = await change(friend.slug, session.apiUrl);

      if (relation === "friends" || change === removeFriendship) {
        answered(friend);
      }

      if (relation === "friends") {
        await friendList.refresh();
      }

      if (relation === "sent") {
        await sentRequest.refresh();
      }

      return { relation };
    } catch (cause) {
      return { error: t(friendshipErrorKey(cause)) };
    }
  };
}

const accept = action(requestFriendship);
const ignore = action(removeFriendship);
const add = action(requestFriendship);
const removeRequest = action(removeFriendship);

const cancel: PersonAction = async (friend) => {
  const result = await removeRequest(friend);

  if (!result.error) {
    // Whoever is not asked any more can be suggested again.
    await Promise.all([sentRequest.refresh(), suggestionsRequest.refresh()]);
  }

  return result;
};

function retry() {
  window.location.reload();
}

useHead(() => ({ title: `${t("nav.friends")} | Gitkut` }));
</script>

<template>
  <GitkutNotice
    v-if="loadFailed"
    alert
    :eyebrow="t('nav.friends')"
    :title="t('page.error.title')"
    :body="t('home.error.body')"
    @login="signIn"
  >
    <RetroButton @click="retry">
      <RotateCcw class="h-4 w-4" />
      {{ t("home.error.retry") }}
    </RetroButton>
  </GitkutNotice>

  <GitkutProfilePageSkeleton v-else-if="!me" />

  <FriendsPage
    v-else
    :me="me"
    :requests="requestsRequest.data.value ?? null"
    :suggestions="suggestionsRequest.data.value ?? null"
    :suggestions-failed="Boolean(suggestionsRequest.error.value)"
    :friends="friendList.data.value ?? null"
    :accept="accept"
    :ignore="ignore"
    :add="add"
    :sent="sentRequest.data.value ?? null"
    :cancel="cancel"
    :invites="invitesRequest.data.value ?? null"
    :invite="invite"
    :cancel-invite="undoInvite"
    :loading="pending || signingOut"
    @logout="signOut"
  />
</template>
