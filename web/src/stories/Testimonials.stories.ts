import type { Meta, StoryObj } from "@storybook/vue3";
import TestimonialsPage from "../components/gitkut/TestimonialsPage.vue";
import WriteTestimonialPage from "../components/gitkut/WriteTestimonialPage.vue";
import {
  gitkutOwnTestimonialsFixture,
  gitkutTestimonialDraftFixture,
  gitkutTestimonialsFixture,
} from "../mocks/fixtures/testimonials";
import { gitkutMeFixture } from "../mocks/fixtures/user";

const meta: Meta = { title: "Pages/Testimonials" };

export default meta;

const done = async () => "";

export const Owner: StoryObj<typeof TestimonialsPage> = {
  render: (args) => ({
    components: { TestimonialsPage },
    setup: () => ({ args }),
    template: '<TestimonialsPage v-bind="args" />',
  }),
  args: {
    me: gitkutMeFixture,
    testimonials: gitkutOwnTestimonialsFixture,
    actions: { accept: done, decline: done, remove: done, report: done },
  },
};

export const OwnerEmpty: StoryObj<typeof TestimonialsPage> = {
  ...Owner,
  args: { ...Owner.args, testimonials: { waiting: [], shown: [], written: [] } },
};

/** The first thing asked is how to write: alone or with the questions. */
export const Write: StoryObj<typeof WriteTestimonialPage> = {
  render: (args) => ({
    components: { WriteTestimonialPage },
    setup: () => ({ args }),
    template: '<WriteTestimonialPage v-bind="args" />',
  }),
  args: {
    me: gitkutMeFixture,
    friend: { name: "Maya Chen", slug: "mayacodes" },
    draft: gitkutTestimonialDraftFixture,
    since: "2026-12-02T12:00:00Z",
    send: done,
  },
};

/** Changing one that is on the page takes it off until it is accepted again. */
export const Rewrite: StoryObj<typeof WriteTestimonialPage> = {
  ...Write,
  args: {
    ...Write.args,
    draft: {
      ...gitkutTestimonialDraftFixture,
      testimonial: gitkutTestimonialsFixture[0] ?? null,
    },
  },
};
