import type { GitkutMe, GitkutUser } from "../../types/gitkut";

export const gitkutUserFixture: GitkutUser = {
  id: 762639,
  username: "teles",
  name: "Teles",
  avatarUrl: "https://avatars.githubusercontent.com/u/762639?v=4",
  url: "https://github.com/teles",
  bio: "Software Engineer / Frontend Developer",
  followers: 196,
  following: 97,
  publicRepos: 121,
  githubCreatedAt: "2011-05-04T19:38:47Z",
};

/** The same person as /api/me describes them while signed in. */
export const gitkutMeFixture: GitkutMe = {
  ...gitkutUserFixture,
  slug: "teles",
  newScraps: 2,
  scrapsSeenAt: "2026-05-09T12:00:00Z",
  friendRequests: 1,
  newTestimonials: 1,
  whoCanWrite: "anyone",
  showReadme: true,
  moderator: false,
};
