import type { Meta, StoryObj } from "@storybook/vue3";
import AccountPage from "../components/gitkut/AccountPage.vue";
import { gitkutBlockedFixture } from "../mocks/fixtures/safety";
import { gitkutMeFixture } from "../mocks/fixtures/user";

const meta: Meta<typeof AccountPage> = {
  title: "Pages/AccountPage",
  component: AccountPage,
};

export default meta;
type Story = StoryObj<typeof AccountPage>;

export const Default: Story = {
  args: { me: gitkutMeFixture, exportUrl: "#", blocked: gitkutBlockedFixture },
};

export const NobodyBlocked: Story = {
  args: { me: gitkutMeFixture, exportUrl: "#", blocked: [] },
};

export const Moderator: Story = {
  args: { me: { ...gitkutMeFixture, moderator: true }, exportUrl: "#", blocked: [] },
};
