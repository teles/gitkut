import type { Meta, StoryObj } from "@storybook/vue3";
import BlogPage from "../components/gitkut/BlogPage.vue";

const meta: Meta<typeof BlogPage> = {
  title: "Pages/BlogPage",
  component: BlogPage,
};

export default meta;
type Story = StoryObj<typeof BlogPage>;

export const Default: Story = {
  args: {
    posts: [
      {
        slug: "compliments",
        date: "2026-12-23",
        subject: "news",
        title: "Compliments: trusty, cool and sexy code",
        summary: "Your friends can now say what they think of you, as on Orkut.",
        cover: { src: "/og.png", alt: "Super trusty" },
        image: null,
        draft: false,
      },
      {
        slug: "less-data",
        date: "2026-12-20",
        subject: "notices",
        title: "We keep less data about you",
        summary: "What Gitkut sees on your GitHub, and what it keeps.",
        cover: null,
        image: null,
        draft: true,
      },
    ],
  },
};

export const Empty: Story = { args: { posts: [] } };
