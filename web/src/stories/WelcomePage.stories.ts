import type { Meta, StoryObj } from "@storybook/vue3";
import WelcomePage from "../components/gitkut/WelcomePage.vue";
import { gitkutEditableProfileFixture } from "../mocks/fixtures/profile";
import { gitkutReposFixture } from "../mocks/fixtures/repos";
import { gitkutMeFixture } from "../mocks/fixtures/user";

const meta: Meta<typeof WelcomePage> = {
  title: "Pages/WelcomePage",
  component: WelcomePage,
};

export default meta;
type Story = StoryObj<typeof WelcomePage>;

export const FirstVisit: Story = {
  args: {
    me: gitkutMeFixture,
    profile: { ...gitkutEditableProfileFixture, mood: "Hacking", featuredRepos: [] },
    repos: gitkutReposFixture,
    step: "edit",
    cardUrl: "/og.png",
    apiUrl: "https://api.gitkut.com",
    version: 1,
  },
};

export const ReadyToShare: Story = {
  args: { ...FirstVisit.args, step: "share" },
};
