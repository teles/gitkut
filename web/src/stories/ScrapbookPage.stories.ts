import type { Meta, StoryObj } from "@storybook/vue3";
import ScrapbookPage from "../components/gitkut/ScrapbookPage.vue";
import { gitkutProfileFixture } from "../mocks/fixtures/profile";
import { gitkutScrapPageFixture } from "../mocks/fixtures/scraps";
import { gitkutMeFixture, gitkutUserFixture } from "../mocks/fixtures/user";

const meta: Meta<typeof ScrapbookPage> = {
  title: "Pages/ScrapbookPage",
  component: ScrapbookPage,
};

export default meta;
type Story = StoryObj<typeof ScrapbookPage>;

/** A visitor who is not signed in can read, and is invited to sign in to write. */
export const Visitor: Story = {
  args: {
    user: gitkutUserFixture,
    profile: gitkutProfileFixture,
    scraps: gitkutScrapPageFixture,
  },
};

/** The owner sees what arrived since their last visit, and can reply and delete. */
export const Owner: Story = {
  args: {
    ...Visitor.args,
    me: gitkutMeFixture,
    seenAt: gitkutMeFixture.scrapsSeenAt,
    newCount: gitkutMeFixture.newScraps,
    actions: {
      reply: async () => "",
      remove: async () => "",
    },
  },
};

/** Only friends may write, and whether the visitor is one could not be found out. */
export const FriendshipUnknown: Story = {
  args: {
    ...Visitor.args,
    me: { ...gitkutMeFixture, username: "octocat", slug: "octocat" },
    whoCanWrite: "friends",
    friendshipFailure: { busy: false, retry: async () => {} },
  },
};

export const Empty: Story = {
  args: {
    ...Visitor.args,
    scraps: { scraps: [], page: 1, pageSize: 10, total: 0 },
  },
};
