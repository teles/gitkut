import type { GitkutEditableProfile, GitkutProfile } from "../../types/gitkut";

export const gitkutProfileFixture: GitkutProfile = {
  slug: "teles",
  displayName: "Teles",
  gitkutBio: "Software Engineer / Frontend Developer",
  mood: "Hacking",
  currentlyHackingOn: "awesome-seo",
  links: ["https://www.linkedin.com/in/telesdev/", "https://teles.dev.br/"],
  theme: "classic-blue",
  isPublic: true,
  createdAt: "2026-05-10T17:33:47.240Z",
  updatedAt: "2026-05-10T17:33:47.240Z",
};

export const gitkutEditableProfileFixture: GitkutEditableProfile = {
  slug: "teles",
  username: "teles",
  avatarUrl: "https://avatars.githubusercontent.com/u/762639?v=4",
  followers: 196,
  publicRepos: 121,
  location: "São Paulo",
  githubName: "Teles",
  githubBio: "Software Engineer",
  displayName: "Teles",
  bio: "Software Engineer / Frontend Developer",
  mood: "Hacking",
  currentlyHackingOn: "awesome-seo",
  featuredRepos: [
    { id: 43190948, name: "awesome-seo" },
    { id: 102418366, name: "array-mixer" },
  ],
  links: ["https://www.linkedin.com/in/telesdev/", "https://teles.dev.br/"],
};
