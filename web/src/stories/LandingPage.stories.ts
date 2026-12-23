import type { Meta, StoryObj } from "@storybook/vue3";
import LandingPage from "../components/gitkut/LandingPage.vue";
import { gitkutMeFixture } from "../mocks/fixtures/user";

const meta: Meta<typeof LandingPage> = {
  title: "Pages/LandingPage",
  component: LandingPage,
};

export default meta;
type Story = StoryObj<typeof LandingPage>;

export const SignedOut: Story = { args: {} };
export const LoginFailed: Story = { args: { loginFailed: true } };
export const SignedIn: Story = { args: { me: gitkutMeFixture } };
