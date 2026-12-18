import type { Meta, StoryObj } from "@storybook/vue3";
import HomePage from "../components/gitkut/HomePage.vue";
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
    repos: gitkutReposFixture,
    scraps: gitkutScrapsFixture,
    totalScraps: 23,
    fortune: "Your next pull request will be approved without changes.",
    actions: {
      reply: async () => "",
      remove: async () => "",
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
