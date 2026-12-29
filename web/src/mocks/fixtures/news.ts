import type { GitkutNews } from "../../types/gitkut";

export const gitkutNewsFixture: GitkutNews = {
  news: [
    {
      id: "news-1",
      person: {
        username: "ada",
        name: "Ada",
        avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
        slug: "ada",
      },
      message: "My recipe book is out. It works offline, even in the kitchen!",
      createdAt: "2026-12-28T15:00:00.000Z",
      repo: {
        name: "recipe-book",
        url: "https://github.com/ada/recipe-book",
        siteUrl: "https://recipes.example.com/",
      },
    },
    {
      id: "news-2",
      person: {
        username: "linus",
        name: "Linus",
        avatarUrl: "https://avatars.githubusercontent.com/u/9919?v=4",
        slug: null,
      },
      message: "A tiny tool to name branches. Tell me what you think.",
      createdAt: "2026-12-26T09:30:00.000Z",
      repo: {
        name: "branch-namer",
        url: "https://github.com/linus/branch-namer",
        siteUrl: null,
      },
    },
  ],
  mine: null,
  nextAt: null,
};
