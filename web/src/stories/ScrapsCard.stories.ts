import type { Meta, StoryObj } from "@storybook/vue3";
import ScrapsCard from "../components/gitkut/ScrapsCard.vue";
import { gitkutScrapsFixture } from "../mocks/fixtures/scraps";

const meta: Meta<typeof ScrapsCard> = {
  title: "Gitkut/ScrapsCard",
  component: ScrapsCard,
};

export default meta;
type Story = StoryObj<typeof ScrapsCard>;

export const Default: Story = {
  args: {
    scraps: gitkutScrapsFixture,
    total: 23,
    username: "teles",
  },
  render: (args) => ({
    components: { ScrapsCard },
    setup() {
      return { args };
    },
    template: '<div class="max-w-[720px] p-4"><ScrapsCard v-bind="args" /></div>',
  }),
};

/** A signed-in visitor can write, reply and remove their own scraps. */
export const SignedInVisitor: Story = {
  ...Default,
  args: {
    ...Default.args,
    viewer: { username: "mayacodes" },
    actions: {
      reply: async () => "",
      remove: async () => "",
    },
  },
};

export const Empty: Story = {
  ...Default,
  args: {
    scraps: [],
    total: 0,
    username: "teles",
  },
};
