import type { Meta, StoryObj } from "@storybook/vue3";
import { gitkutBadgesFixture } from "../mocks/fixtures/badges";
import { gitkutCommunitiesFixture } from "../mocks/fixtures/communities";
import {
  gitkutFriendPageFixture,
  gitkutFriendshipFixture,
} from "../mocks/fixtures/friends";
import { gitkutProfileFixture } from "../mocks/fixtures/profile";
import { gitkutReposFixture } from "../mocks/fixtures/repos";
import { gitkutScrapsFixture } from "../mocks/fixtures/scraps";
import { gitkutMeFixture, gitkutUserFixture } from "../mocks/fixtures/user";
import PublicProfilePage from "../components/gitkut/PublicProfilePage.vue";

const meta: Meta<typeof PublicProfilePage> = {
  title: "Pages/PublicProfilePage",
  component: PublicProfilePage,
};

export default meta;
type Story = StoryObj<typeof PublicProfilePage>;

export const Default: Story = {
  args: {
    user: gitkutUserFixture,
    repos: gitkutReposFixture,
    scraps: gitkutScrapsFixture,
    totalScraps: 23,
    communities: gitkutCommunitiesFixture,
    badges: gitkutBadgesFixture,
    friends: gitkutFriendPageFixture,
    loading: false,
  },
};

/** What the owner sees on their own page while signed in. */
export const SignedInOwner: Story = {
  args: {
    ...Default.args,
    me: gitkutMeFixture,
    scrapActions: {
      reply: async () => "",
      remove: async () => "",
    },
  },
};

const visitor = { ...gitkutMeFixture, username: "octocat", slug: "octocat" };

/** Someone else, signed in, who is not a friend yet. */
export const SignedInVisitor: Story = {
  args: {
    ...Default.args,
    me: visitor,
    inCommon: gitkutFriendshipFixture.inCommon,
    friendship: {
      relation: "none",
      since: null,
      busy: false,
      error: "",
      add: async () => {},
      undo: async () => {},
    },
  },
};

/** The owner keeps the scrapbook for friends, and the visitor is not one. */
export const FriendsOnlyScrapbook: Story = {
  args: {
    ...SignedInVisitor.args,
    profile: { ...gitkutProfileFixture, whoCanWrite: "friends" },
  },
};
