import type {
  GitkutOwnTestimonials,
  GitkutTestimonial,
  GitkutTestimonialDraft,
  GitkutTestimonialPage,
} from "../../types/gitkut";

const maya = {
  username: "mayacodes",
  name: "Maya Chen",
  avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
  slug: "mayacodes",
};
const jon = {
  username: "jonbell",
  name: "Jon Bell",
  avatarUrl: "https://avatars.githubusercontent.com/u/9919?v=4",
  slug: "jonbell",
};

export const gitkutTestimonialsFixture: GitkutTestimonial[] = [
  {
    id: "testimonial-1",
    message:
      "We met when the deploy broke on a Friday night. I will never forget the day Teles stayed until 11pm because of one pixel.",
    writtenAt: "2026-12-20T12:00:00.000Z",
    person: maya,
    accepted: true,
  },
  {
    id: "testimonial-2",
    message: "Answers the question you were afraid to ask, and never sighs.",
    writtenAt: "2026-12-18T12:00:00.000Z",
    person: jon,
    accepted: true,
  },
];

export const gitkutTestimonialPageFixture: GitkutTestimonialPage = {
  testimonials: gitkutTestimonialsFixture,
  page: 1,
  pageSize: 10,
  total: 2,
};

export const gitkutOwnTestimonialsFixture: GitkutOwnTestimonials = {
  waiting: [
    {
      id: "testimonial-3",
      message: "Don't accept this one! Did you hear who is coming to the party?",
      writtenAt: "2026-12-22T12:00:00.000Z",
      person: jon,
      accepted: false,
    },
  ],
  shown: gitkutTestimonialsFixture,
  written: [
    {
      id: "testimonial-4",
      message: "Maya explains things without making you feel dumb.",
      writtenAt: "2026-12-21T12:00:00.000Z",
      person: maya,
      accepted: false,
    },
  ],
};

export const gitkutTestimonialDraftFixture: GitkutTestimonialDraft = {
  testimonial: null,
  lastScrap: {
    message: "Thanks for reviewing that CSS PR so late!",
    authorName: "Maya",
  },
};
