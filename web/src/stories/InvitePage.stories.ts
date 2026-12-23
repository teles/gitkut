import type { Meta, StoryObj } from "@storybook/vue3";
import InvitePage from "../components/gitkut/InvitePage.vue";
import { gitkutProfileFixture } from "../mocks/fixtures/profile";
import { gitkutMeFixture, gitkutUserFixture } from "../mocks/fixtures/user";

const meta: Meta<typeof InvitePage> = {
  title: "Pages/InvitePage",
  component: InvitePage,
};

export default meta;
type Story = StoryObj<typeof InvitePage>;

export const Invited: Story = {
  args: { user: gitkutUserFixture, profile: gitkutProfileFixture },
};

export const OwnLink: Story = {
  args: { ...Invited.args, me: gitkutMeFixture },
};
