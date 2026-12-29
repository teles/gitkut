import type { Meta, StoryObj } from "@storybook/vue3";
import {
  gitkutFriendPageFixture,
  gitkutFriendshipFixture,
} from "../mocks/fixtures/friends";
import { gitkutNewsFixture } from "../mocks/fixtures/news";
import { gitkutProfileFixture } from "../mocks/fixtures/profile";
import { gitkutReadmeFixture } from "../mocks/fixtures/readme";
import { gitkutReposFixture } from "../mocks/fixtures/repos";
import { gitkutScrapsFixture } from "../mocks/fixtures/scraps";
import { gitkutMeFixture, gitkutUserFixture } from "../mocks/fixtures/user";
import { gitkutTestimonialPageFixture } from "../mocks/fixtures/testimonials";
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
    profile: gitkutProfileFixture,
    repoStats: { stars: 850, mainLanguage: "TypeScript" },
    friends: gitkutFriendPageFixture,
    compliments: { trusty: 3, cool: 2, sexy: 1 },
    testimonials: gitkutTestimonialPageFixture,
    loading: false,
  },
};

/** What the owner sees on their own page while signed in. */
export const SignedInOwner: Story = {
  args: {
    ...Default.args,
    me: gitkutMeFixture,
    featuredRepos: gitkutReposFixture.slice(4, 7),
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
      block: async () => {},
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

/**
 * The friendship could not be looked up. Where only friends may write, the
 * page says that it does not know, and never "friends only".
 */
export const FriendshipUnknown: Story = {
  args: {
    ...FriendsOnlyScrapbook.args,
    friendship: null,
    friendshipFailure: { busy: false, retry: async () => {} },
  },
};

/** The owner keeps a README in their .gitkut repository. */
export const WithReadme: Story = {
  args: { ...Default.args, readme: gitkutReadmeFixture },
};

/** A friend, who can say what they think of the owner. */
export const SignedInFriend: Story = {
  args: {
    ...SignedInVisitor.args,
    friendship: {
      relation: "friends",
      since: "2026-12-02T12:00:00Z",
      busy: false,
      error: "",
      add: async () => {},
      undo: async () => {},
      block: async () => {},
    },
    complimentsControl: {
      given: { trusty: 3, cool: 1, sexy: 0 },
      busy: false,
      error: "",
      give: async () => {},
    },
  },
};

const news = {
  ...gitkutNewsFixture.news[0]!,
  person: { ...gitkutMeFixture, name: "Teles" },
};

/** The owner told their friends something, and can change or delete it. */
export const OwnerWithNews: Story = {
  args: {
    ...SignedInOwner.args,
    news,
    newsActions: { edit: async () => "", remove: async () => "" },
  },
};

/** A friend sees it too. Nobody else does. */
export const FriendWithNews: Story = {
  args: { ...SignedInFriend.args, news, newsActions: { report: async () => "" } },
};

/** The owner has no README yet, and learns that they can have one. */
export const OwnerWithoutReadme: Story = {
  args: { ...SignedInOwner.args, readmeMissing: true },
};
