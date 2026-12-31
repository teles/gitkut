import type { Meta, StoryObj } from "@storybook/vue3";
import GitkutNotice from "../components/gitkut/GitkutNotice.vue";
import { gitkutMeFixture } from "../mocks/fixtures/user";

const meta: Meta<typeof GitkutNotice> = {
  title: "Pages/GitkutNotice",
  component: GitkutNotice,
};

export default meta;
type Story = StoryObj<typeof GitkutNotice>;

export const BadServer: Story = {
  args: {
    alert: true,
    me: gitkutMeFixture,
    title: "Something broke on our side, not yours.",
    body: "Give it a moment and try again.",
  },
};

export const NotFound: Story = {
  args: {
    missing: true,
    title: "No donuts here.",
    body: "This page does not exist, or someone ate it before you got here.",
  },
};
