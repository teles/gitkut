import type { Meta, StoryObj } from "@storybook/vue3";
import EditProfilePage from "../components/gitkut/EditProfilePage.vue";
import { gitkutEditableProfileFixture } from "../mocks/fixtures/profile";
import { gitkutReposFixture } from "../mocks/fixtures/repos";
import { gitkutMeFixture } from "../mocks/fixtures/user";

const meta: Meta<typeof EditProfilePage> = {
  title: "Pages/EditProfilePage",
  component: EditProfilePage,
};

export default meta;
type Story = StoryObj<typeof EditProfilePage>;

export const Default: Story = {
  args: {
    me: gitkutMeFixture,
    profile: gitkutEditableProfileFixture,
    repos: gitkutReposFixture,
    apiUrl: "https://api.gitkut.com",
    version: 1,
  },
};

export const NothingChosen: Story = {
  args: {
    ...Default.args,
    profile: { ...gitkutEditableProfileFixture, featuredRepos: [] },
  },
};

/** GitHub did not answer: the current choices stay, by name. */
export const GitHubUnavailable: Story = {
  args: { ...Default.args, repos: [] },
};

/** They keep the README of their .gitkut repository off their page. */
export const ReadmeOff: Story = {
  args: { ...Default.args, me: { ...gitkutMeFixture, showReadme: false } },
};
