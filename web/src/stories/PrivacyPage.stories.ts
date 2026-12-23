import type { Meta, StoryObj } from "@storybook/vue3";
import PrivacyPage from "../components/gitkut/PrivacyPage.vue";
import { gitkutMeFixture } from "../mocks/fixtures/user";

const meta: Meta<typeof PrivacyPage> = {
  title: "Pages/PrivacyPage",
  component: PrivacyPage,
};

export default meta;
type Story = StoryObj<typeof PrivacyPage>;

export const Visitor: Story = {};

export const SignedIn: Story = { args: { me: gitkutMeFixture } };
