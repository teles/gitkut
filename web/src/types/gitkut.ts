export type GitkutUser = {
  id: number;
  username: string;
  name: string | null;
  avatarUrl: string;
  url: string;
  bio: string | null;
  followers: number;
  following: number;
  publicRepos: number;
  githubCreatedAt?: string | null;
};

/** The signed-in user, as /api/me describes them. */
export type GitkutMe = GitkutUser & {
  /** The path of their public page: gitkut.com/<slug>. */
  slug: string;
  /** Scraps other people wrote on their page since they last opened it. */
  newScraps: number;
  scrapsSeenAt: string | null;
};

export type GitkutRepo = {
  id: number;
  name: string;
  fullName: string;
  url: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  isFork: boolean;
  updatedAt: string;
};

export type GitkutProfile = {
  slug: string;
  displayName: string | null;
  gitkutBio: string | null;
  mood: string;
  currentlyHackingOn: string | null;
  theme: string;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
};

export type GitkutPublicProfile = {
  profile: GitkutProfile;
  user: GitkutUser;
  repos: GitkutRepo[];
};

export type GitkutScrap = {
  id: string;
  authorName: string;
  /** Null when the account that wrote the scrap no longer exists. */
  authorUsername: string | null;
  authorAvatarUrl: string | null;
  /** The author's public page, when they have one. */
  authorSlug: string | null;
  message: string;
  createdAt: string;
};

export type GitkutScrapPage = {
  scraps: GitkutScrap[];
  page: number;
  pageSize: number;
  total: number;
};

export type GitkutCommunity = {
  id: string;
  name: string;
  slug: string;
  members: number;
  description: string;
};

export type GitkutBadge = {
  id: string;
  label: string;
  description: string;
  tone: "pink" | "blue" | "yellow" | "gray";
};

/** The topbar section that belongs to the signed-in person. */
export type TopbarSection = "home" | "profile" | "scrapbook";

/**
 * What a list of scraps can do. Each action resolves to a message for the
 * reader when it fails, and to an empty string when it worked.
 */
export type ScrapActions = {
  /** Posts a scrap on the page of the person who wrote this one. */
  reply?: (scrap: GitkutScrap, message: string) => Promise<string>;
  remove?: (scrap: GitkutScrap) => Promise<string>;
};
