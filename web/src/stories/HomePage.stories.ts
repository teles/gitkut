import type { Meta, StoryObj } from "@storybook/vue3";
import HomePage from "../components/gitkut/HomePage.vue";
import { gitkutNewsFixture } from "../mocks/fixtures/news";
import { gitkutReposFixture } from "../mocks/fixtures/repos";
import { gitkutScrapsFixture } from "../mocks/fixtures/scraps";
import { gitkutMeFixture } from "../mocks/fixtures/user";

const meta: Meta<typeof HomePage> = {
  title: "Pages/HomePage",
  component: HomePage,
};

export default meta;
type Story = StoryObj<typeof HomePage>;

export const Default: Story = {
  args: {
    me: gitkutMeFixture,
    repoStats: { stars: 850, mainLanguage: "TypeScript" },
    scraps: gitkutScrapsFixture,
    totalScraps: 23,
    fortune: "Your next pull request will be approved without changes.",
    actions: {
      reply: async () => "",
      remove: async () => "",
    },
    news: gitkutNewsFixture,
    newsActions: {
      loadRepos: async () => gitkutReposFixture,
      tell: async () => "",
      remove: async () => "",
      edit: async () => "",
      report: async () => "",
    },
  },
};

/** Nobody told anything yet: one line, and the way to be the first. */
export const NoNews: Story = {
  args: { ...Default.args, news: { news: [], mine: null, nextAt: null } },
};

/** The reader told their friends something this week. */
export const OwnNews: Story = {
  args: {
    ...Default.args,
    news: {
      news: gitkutNewsFixture.news,
      mine: {
        id: "news-3",
        person: { ...gitkutMeFixture, name: "Teles" },
        message: "Flags of the whole world, drawn only with CSS!",
        createdAt: "2026-12-29T12:00:00.000Z",
        repo: {
          name: "tailwindcss-tiny-flags",
          url: "https://github.com/teles/tailwindcss-tiny-flags",
          siteUrl: "https://teles.dev.br/tailwindcss-tiny-flags/",
        },
      },
      nextAt: "2027-01-05T12:00:00.000Z",
    },
  },
};

/** A page nobody has written on yet. */
export const NoScraps: Story = {
  args: {
    ...Default.args,
    me: { ...gitkutMeFixture, newScraps: 0, scrapsSeenAt: null },
    scraps: [],
    totalScraps: 0,
  },
};
