import type { Meta, StoryObj } from "@storybook/vue3";
import FriendsPage from "../components/gitkut/FriendsPage.vue";
import {
  gitkutFriendPageFixture,
  gitkutFriendRequestsFixture,
  gitkutFriendSuggestionsFixture,
  gitkutInvitesFixture,
  gitkutSentRequestsFixture,
} from "../mocks/fixtures/friends";
import { gitkutMeFixture } from "../mocks/fixtures/user";

const meta: Meta<typeof FriendsPage> = {
  title: "Pages/FriendsPage",
  component: FriendsPage,
};

export default meta;
type Story = StoryObj<typeof FriendsPage>;

export const Default: Story = {
  args: {
    me: { ...gitkutMeFixture, friendRequests: 2 },
    requests: gitkutFriendRequestsFixture,
    sent: gitkutSentRequestsFixture,
    suggestions: gitkutFriendSuggestionsFixture,
    friends: gitkutFriendPageFixture,
    accept: async () => ({ relation: "friends" }),
    ignore: async () => ({ relation: "none" }),
    cancel: async () => ({ relation: "none" }),
    add: async () => ({ relation: "sent" }),
    invites: gitkutInvitesFixture,
    invite: async (username) => ({ username }),
    cancelInvite: async () => ({}),
  },
};

/** The suggestions arrive after the page, once GitHub has answered. */
export const LoadingSuggestions: Story = {
  args: { ...Default.args, suggestions: null },
};

export const NewHere: Story = {
  args: {
    ...Default.args,
    me: { ...gitkutMeFixture, friendRequests: 0 },
    requests: [],
    sent: { requests: [], total: 0 },
    invites: [],
    suggestions: {
      suggestions: [],
      total: 0,
      followingNotOnGitkut: 97,
      unavailable: false,
    },
    friends: { friends: [], page: 1, pageSize: 24, total: 0 },
  },
};

export const GitHubUnavailable: Story = {
  args: {
    ...Default.args,
    suggestions: {
      suggestions: [],
      total: 0,
      followingNotOnGitkut: 0,
      unavailable: true,
    },
  },
};

/** Everyone from their GitHub who is here was already asked. */
export const EveryoneAsked: Story = {
  args: {
    ...NewHere.args,
    sent: gitkutSentRequestsFixture,
  },
};
