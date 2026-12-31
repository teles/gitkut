<script setup lang="ts">
import { LogIn } from "lucide-vue-next";
import GitkutNotice from "../../components/gitkut/GitkutNotice.vue";
import GitkutProfilePageSkeleton from "../../components/gitkut/GitkutProfilePageSkeleton.vue";
import ScrapbookPage from "../../components/gitkut/ScrapbookPage.vue";
import RetroButton from "../../components/retro/RetroButton.vue";
import { useGitkutI18n } from "../../i18n";
import { markScrapsSeen, setWhoCanWrite } from "../../services/gitkutApi";
import type { GitkutScrap, ScrapActions, WhoCanWrite } from "../../types/gitkut";
import { lastPageInstead, pageFromQuery, scrapbookPath } from "../../utils/scraps";

const { t } = useGitkutI18n();
const route = useRoute();
const page = computed(() => pageFromQuery(route.query.page));

const session = useGitkutSession();
const publicProfile = usePublicProfile();
const scrapbook = useScrapbook({
  key: `scrapbook-${publicProfile.slug ?? "none"}`,
  slug: publicProfile.slug ?? "",
  page,
});

await Promise.all([session.ready, publicProfile.ready, scrapbook.ready]);

const { me, signingOut, signIn, signOut } = session;
const { profile, status, loading, slug } = publicProfile;
const { data: scraps, posting, postError } = scrapbook;

// An address past the last page goes to the last page that exists.
const lastPage = lastPageInstead(page.value, scraps.value);

if (slug && lastPage) {
  await navigateTo(scrapbookPath(slug, lastPage), { replace: true });
}

const isOwner = computed(
  () =>
    Boolean(me.value && profile.value) &&
    me.value?.username.toLowerCase() === profile.value?.user.username.toLowerCase(),
);

const friendship = useFriendship({
  key: `friendship-${slug ?? "none"}`,
  slug: slug ?? "",
  username: () => profile.value?.user.username ?? "",
  enabled: Boolean(me.value && profile.value && !isOwner.value),
  onChange(before, after) {
    if (before === "blocked" || after === "blocked") {
      scrapbook.refresh();
    }

    if (before === "received" && me.value) {
      me.value = {
        ...me.value,
        friendRequests: Math.max(0, me.value.friendRequests - 1),
      };
    }
  },
});

await friendship.ready;

// The owner can keep the scrapbook for friends. The choice shows at once.
const whoCanWrite = ref<WhoCanWrite>(profile.value?.profile.whoCanWrite ?? "anyone");
const savingSetting = ref(false);
const settingError = ref("");

async function changeWhoCanWrite(value: WhoCanWrite) {
  savingSetting.value = true;
  settingError.value = "";

  try {
    whoCanWrite.value = await setWhoCanWrite(value, session.apiUrl);

    if (me.value) {
      me.value = { ...me.value, whoCanWrite: whoCanWrite.value };
    }
  } catch {
    settingError.value = t("scrapbook.who.error");
  } finally {
    savingSetting.value = false;
  }
}

// What was new when the owner arrived stays marked for the whole visit, even
// after the API has been told that they have seen it.
const seenAtOnArrival = isOwner.value ? (me.value?.scrapsSeenAt ?? null) : undefined;
const newOnArrival = isOwner.value ? (me.value?.newScraps ?? 0) : 0;

onMounted(async () => {
  // New scraps are at the top of the first page, so that is where they count
  // as seen.
  if (!isOwner.value || !me.value || newOnArrival === 0 || page.value !== 1) {
    return;
  }

  try {
    await markScrapsSeen(session.apiUrl);
    me.value = { ...me.value, newScraps: 0 };
  } catch {
    // The counter simply stays as it is until the next visit.
  }
});

async function postScrap(message: string, done: (posted: boolean) => void) {
  const posted = await scrapbook.post(message);

  done(posted);

  // A new scrap goes to the top of the first page.
  if (posted && slug && page.value !== 1) {
    await navigateTo(scrapbookPath(slug));
  }
}

const actions: ScrapActions = {
  ...scrapbook.actions,
  async remove(scrap: GitkutScrap) {
    const error = (await scrapbook.actions.remove?.(scrap)) ?? "";

    // Removing the only scrap of a later page leaves it empty: step back.
    if (!error && slug && page.value > 1 && scraps.value?.scraps.length === 0) {
      await navigateTo(scrapbookPath(slug, page.value - 1), { replace: true });
    }

    return error;
  },
};

useHead(() => {
  if (!profile.value) {
    return { title: `/${slug ?? publicProfile.rawSlug} | Gitkut` };
  }

  const name =
    profile.value.profile.displayName ||
    profile.value.user.name ||
    profile.value.user.username;

  return { title: `${t("scrapbook.title", { name })} | Gitkut` };
});
</script>

<template>
  <GitkutProfilePageSkeleton v-if="loading" :me="me" @login="signIn" />

  <ScrapbookPage
    v-else-if="profile"
    :user="profile.user"
    :profile="profile.profile"
    :scraps="scraps ?? null"
    :me="me"
    :seen-at="seenAtOnArrival"
    :new-count="newOnArrival"
    :actions="actions"
    :posting="posting"
    :post-error="postError"
    :reported="scrapbook.reported.value"
    :who-can-write="whoCanWrite"
    :friendship="friendship.control.value"
    :friendship-failure="friendship.failure.value"
    :saving-setting="savingSetting"
    :setting-error="settingError"
    :loading="signingOut"
    @post="postScrap"
    @set-who-can-write="changeWhoCanWrite"
    @login="signIn"
    @logout="signOut"
  />

  <GitkutNotice
    v-else
    :me="me"
    :alert="status === 'error'"
    :missing="status !== 'error'"
    :eyebrow="t('profilePage.eyebrow')"
    :title="status === 'error' ? t('profilePage.error') : t('profilePage.notFound')"
    :body="
      status === 'error'
        ? t('profilePage.error.body')
        : status === 'reserved'
          ? t('profilePage.notFound.reserved')
          : t('profilePage.notFound.missing', { slug: slug ?? '' })
    "
    @login="signIn"
    @logout="signOut"
  >
    <RetroButton v-if="!me && status !== 'error'" @click="signIn">
      <LogIn class="h-4 w-4" />
      {{ t("nav.signInWithGitHub") }}
    </RetroButton>
  </GitkutNotice>
</template>
