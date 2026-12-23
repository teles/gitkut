import type { Meta, StoryObj } from "@storybook/vue3";
import ReportsPage from "../components/gitkut/ReportsPage.vue";
import { gitkutReportedScrapsFixture } from "../mocks/fixtures/safety";
import { gitkutMeFixture } from "../mocks/fixtures/user";

const meta: Meta<typeof ReportsPage> = {
  title: "Pages/ReportsPage",
  component: ReportsPage,
};

export default meta;
type Story = StoryObj<typeof ReportsPage>;

const me = { ...gitkutMeFixture, moderator: true };

export const Default: Story = { args: { me, reports: gitkutReportedScrapsFixture } };

export const NothingToReview: Story = { args: { me, reports: [] } };
