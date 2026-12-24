import type { Meta, StoryObj } from "@storybook/vue3";
import FriendshipButton from "../components/gitkut/FriendshipButton.vue";
import type { FriendRelation, FriendshipControl } from "../types/gitkut";

const meta: Meta<typeof FriendshipButton> = {
  title: "Gitkut/FriendshipButton",
  component: FriendshipButton,
  decorators: [() => ({ template: '<div style="max-width: 280px"><story /></div>' })],
};

export default meta;
type Story = StoryObj<typeof FriendshipButton>;

function control(relation: FriendRelation, extra: Partial<FriendshipControl> = {}) {
  return {
    relation,
    since: relation === "friends" ? "2026-12-02T10:00:00Z" : null,
    busy: false,
    error: "",
    add: async () => {},
    undo: async () => {},
    block: async () => {},
    ...extra,
  } satisfies FriendshipControl;
}

/** Nobody is signed in: the button leads to the GitHub sign-in. */
export const SignedOut: Story = { args: { name: "Kenji", signedIn: false } };

export const NotFriends: Story = {
  args: { name: "Kenji", signedIn: true, control: control("none") },
};

export const RequestSent: Story = {
  args: { name: "Kenji", signedIn: true, control: control("sent") },
};

export const RequestReceived: Story = {
  args: { name: "Kenji", signedIn: true, control: control("received") },
};

export const Friends: Story = {
  args: { name: "Kenji", signedIn: true, control: control("friends") },
};

export const Blocked: Story = {
  args: { name: "Kenji", signedIn: true, control: control("blocked") },
};

/** Asking about the friendship failed: no button to add, and a way to ask again. */
export const LookupFailed: Story = {
  args: {
    name: "Kenji",
    signedIn: true,
    failure: { busy: false, retry: async () => {} },
  },
};

export const DailyLimit: Story = {
  args: {
    name: "Kenji",
    signedIn: true,
    control: control("none", {
      error: "You have sent many friend requests today. Try again tomorrow.",
    }),
  },
};
