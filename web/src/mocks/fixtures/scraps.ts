import type { GitkutScrap, GitkutScrapPage } from "../../types/gitkut";

export const gitkutScrapsFixture: GitkutScrap[] = [
  {
    id: "scrap-1",
    authorName: "Maya Chen",
    authorUsername: "mayacodes",
    authorAvatarUrl: null,
    authorSlug: "mayacodes",
    message:
      "The profile importer feels delightfully old-school. Save me a seat in the CSS community.",
    createdAt: "2026-05-10T07:20:00Z",
    replies: [
      {
        id: "scrap-9",
        authorName: "Teles",
        message: "Saved! Front row.",
        createdAt: "2026-05-10T08:00:00Z",
      },
    ],
  },
  {
    id: "scrap-2",
    authorName: "Jon Bell",
    authorUsername: "jonbell",
    authorAvatarUrl: null,
    authorSlug: "jonbell",
    message:
      "Left a star on awesome-seo. This is exactly the kind of curated web I miss.",
    createdAt: "2026-05-09T18:10:00Z",
    replyTo: { authorName: "Teles", message: "Which of my lists do you like most?" },
  },
];

export const gitkutScrapPageFixture: GitkutScrapPage = {
  scraps: gitkutScrapsFixture,
  page: 1,
  pageSize: 10,
  total: 23,
};
