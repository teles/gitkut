import type { GitkutBlockedPerson, GitkutReport } from "../../types/gitkut";

export const gitkutBlockedFixture: GitkutBlockedPerson[] = [
  {
    username: "spammer",
    name: "Definitely Not Spam",
    avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
    blockedAt: "2026-12-20T12:00:00.000Z",
  },
];

export const gitkutReportsFixture: GitkutReport[] = [
  {
    kind: "scrap",
    id: "scrap-9",
    message: "Buy 10,000 followers now!!!",
    reasons: ["spam"],
    reports: 3,
    firstReportedAt: "2026-12-22T09:00:00.000Z",
    authorUsername: "spammer",
    pageSlug: "octocat",
    deleted: false,
  },
  {
    kind: "testimonial",
    id: "testimonial-10",
    message: "Something unkind.",
    reasons: ["abuse", "other"],
    reports: 1,
    firstReportedAt: "2026-12-22T15:30:00.000Z",
    authorUsername: "spammer",
    pageSlug: "teles",
    deleted: true,
  },
  {
    kind: "news",
    id: "news-9",
    message:
      "Earn money while you sleep!\n\neasy-money\nhttps://github.com/spammer/easy-money\nhttps://money.example.com/",
    reasons: ["spam"],
    reports: 2,
    firstReportedAt: "2026-12-29T10:00:00.000Z",
    authorUsername: "spammer",
    pageSlug: "spammer",
    deleted: false,
  },
];
