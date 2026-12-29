import type { Locale } from "../i18n/messages";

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
  /** Only sent with a public profile. */
  location?: string | null;
};

/** The signed-in user, as /api/me describes them. */
export type GitkutMe = GitkutUser & {
  /** The path of their public page: gitkut.com/<slug>. */
  slug: string;
  /** Scraps other people wrote on their page since they last opened it. */
  newScraps: number;
  scrapsSeenAt: string | null;
  /** Friend requests waiting for their answer. */
  friendRequests: number;
  /** Testimonials waiting for their answer. */
  newTestimonials: number;
  whoCanWrite: WhoCanWrite;
  /** Whether the README of their .gitkut repository shows on their page. */
  showReadme: boolean;
  /**
   * The language the API remembers for them: null when it knows none yet, and
   * missing from an API one release behind.
   */
  locale?: Locale | null;
  /** Whether they review reported scraps. */
  moderator: boolean;
};

/** Who may write on someone's scrapbook. */
export type WhoCanWrite = "anyone" | "friends";

export type GitkutRepo = {
  id: number;
  name: string;
  fullName: string;
  url: string;
  /** The site of the project. Missing from an API one release behind. */
  siteUrl?: string | null;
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
  /** Where else to find them. Missing from an API one release behind. */
  links?: string[];
  theme: string;
  isPublic: boolean;
  /** Missing from an API one release behind, which means "anyone". */
  whoCanWrite?: WhoCanWrite;
  /** The owner's language, which the image of a shared link uses. */
  locale?: Locale | null;
  createdAt: string;
  updatedAt: string;
};

export type GitkutPublicProfile = {
  profile: GitkutProfile;
  user: GitkutUser;
  /** The most recently updated ones. */
  repos: GitkutRepo[];
  /** The ones the owner chose, in their order. Empty when they chose none. */
  featuredRepos: GitkutRepo[];
  repoStats: GitkutRepoStats | null;
  /** The average of what friends said. */
  compliments: GitkutCompliments;
};

/** From 1 to 3 icons for each quality, or 0 when there is none. */
export type GitkutCompliments = { trusty: number; cool: number; sexy: number };

/** Totals over every public repository; null when GitHub did not answer. */
export type GitkutRepoStats = { stars: number; mainLanguage: string | null };

/** What the edit page starts from. */
export type GitkutEditableProfile = {
  slug: string;
  username: string;
  avatarUrl: string;
  followers: number;
  publicRepos: number;
  location: string | null;
  githubName: string | null;
  githubBio: string | null;
  displayName: string | null;
  bio: string | null;
  mood: string;
  currentlyHackingOn: string | null;
  featuredRepos: { id: number; name: string }[];
  links: string[];
};

/** What the edit page saves. An empty name or bio shows the GitHub one. */
export type GitkutProfileDraft = {
  displayName: string;
  bio: string;
  mood: string;
  currentlyHackingOn: string;
  featuredRepoIds: number[];
  links: string[];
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
  /** The owner of the page shows it on the card in their GitHub README. */
  onReadme?: boolean;
  /** What this scrap answers. */
  replyTo?: { authorName: string; message: string } | null;
  /** What the owner of the page answered, on the page of the author. */
  replies?: GitkutScrapReply[];
};

export type GitkutScrapReply = {
  id: string;
  authorName: string;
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
export type TopbarSection = "home" | "profile" | "scrapbook" | "friends";

/** A person in a list of friends, requests or suggestions. */
export type GitkutFriend = {
  username: string;
  name: string;
  avatarUrl: string;
  /** Their public page, or null when their profile is private. */
  slug: string | null;
};

export type GitkutFriendPage = {
  friends: GitkutFriend[];
  page: number;
  pageSize: number;
  total: number;
};

/**
 * Where the signed-in person stands with someone else.
 * - sent: they asked and are waiting (an ignored request still looks like this).
 * - received: the other person asked them.
 * - blocked: they blocked the other person. Someone who was blocked sees none.
 */
export type FriendRelation =
  "self" | "none" | "sent" | "received" | "friends" | "blocked";

export type GitkutFriendship = {
  relation: FriendRelation;
  /** When they became friends. */
  since: string | null;
  inCommon: { total: number; friends: GitkutFriend[] };
  /** What the viewer said about the other person, while they are friends. */
  compliments?: GitkutCompliments | null;
};

export type GitkutFriendRequest = GitkutFriend & {
  createdAt: string;
  friendsInCommon: number;
};

/** Friend requests the person sent and nobody has said yes to. */
export type GitkutSentRequests = {
  requests: (GitkutFriend & { createdAt: string })[];
  total: number;
};

/** Why someone is suggested: the only source is who follows whom on GitHub. */
export type SuggestionReason = "mutual" | "following" | "follower";

export type GitkutFriendSuggestion = GitkutFriend & { reason: SuggestionReason };

/** Someone invited who is not on Gitkut yet. */
export type GitkutInvite = {
  username: string;
  name: string;
  avatarUrl: string;
  createdAt: string;
};

/** A piece of a README: a text, or an allowed element. Never HTML. */
export type ReadmeNode =
  string | { tag: string; attrs?: Record<string, string>; children?: ReadmeNode[] };

export type GitkutReadme = { nodes: ReadmeNode[]; truncated: boolean };

export type GitkutFriendSuggestions = {
  suggestions: GitkutFriendSuggestion[];
  total: number;
  /** Accounts the person follows on GitHub that have no Gitkut account. */
  followingNotOnGitkut: number;
  /** GitHub could not be reached and there was no copy to fall back on. */
  unavailable: boolean;
};

/** What the viewer says about a friend, and how to change it. */
export type ComplimentsControl = {
  given: GitkutCompliments;
  busy: boolean;
  error: string;
  give: (compliments: GitkutCompliments) => Promise<void>;
};

/**
 * The friendship between the signed-in person and the owner of a page, with
 * what they can do about it. `error` is already translated, and empty when
 * the last action worked.
 */
export type FriendshipControl = {
  relation: FriendRelation;
  since: string | null;
  busy: boolean;
  error: string;
  /** Sends a request, or accepts one when the other person asked first. */
  add: () => Promise<void>;
  /** Cancels a request, ignores one, or ends the friendship. */
  undo: () => Promise<void>;
  /** Blocks or unblocks the other person. */
  block: (blocking: boolean) => Promise<void>;
};

/**
 * A friendship that could not be looked up, with the way to ask again. It is
 * not the same as not being friends, so it gets its own words on the page.
 */
export type FriendshipFailure = {
  /** Asking again right now. */
  busy: boolean;
  retry: () => Promise<void>;
};

/** Someone the signed-in person blocked. */
export type GitkutBlockedPerson = {
  username: string;
  name: string;
  avatarUrl: string;
  blockedAt: string;
};

export type ReportReason = "spam" | "abuse" | "other";

/** A reported scrap, testimonial or news waiting for a moderator. */
export type GitkutReport = {
  kind: "scrap" | "testimonial" | "news";
  id: string;
  message: string;
  reasons: ReportReason[];
  reports: number;
  firstReportedAt: string;
  authorUsername: string | null;
  pageSlug: string;
  deleted: boolean;
};

/**
 * What a list of scraps can do. Each action resolves to a message for the
 * reader when it fails, and to an empty string when it worked.
 */
export type ScrapActions = {
  /** Posts a scrap on the page of the person who wrote this one. */
  reply?: (scrap: GitkutScrap, message: string) => Promise<string>;
  remove?: (scrap: GitkutScrap) => Promise<string>;
  report?: (scrap: GitkutScrap, reason: ReportReason) => Promise<string>;
  /** Shows a scrap on the owner's README card, or takes it off. */
  readme?: (scrap: GitkutScrap, shown: boolean) => Promise<string>;
};

/** What someone told their friends about one of their projects. */
export type GitkutNewsItem = {
  id: string;
  person: GitkutFriend;
  message: string;
  createdAt: string;
  repo: { name: string; url: string; siteUrl: string | null };
};

export type GitkutNews = {
  /** What friends told, newest first. */
  news: GitkutNewsItem[];
  /** What the reader told. */
  mine: GitkutNewsItem | null;
  /** When the reader may tell something else, or null for now. */
  nextAt: string | null;
};

/** Like the scrap actions, each resolves to an error, or to "". */
export type NewsItemActions = {
  edit?: (news: GitkutNewsItem, message: string) => Promise<string>;
  remove?: () => Promise<string>;
  report?: (news: GitkutNewsItem, reason: ReportReason) => Promise<string>;
};

export type FriendNewsActions = NewsItemActions & {
  loadRepos?: () => Promise<GitkutRepo[]>;
  tell?: (repoId: number, message: string) => Promise<string>;
};

/** What a friend wrote about someone. */
export type GitkutTestimonial = {
  id: string;
  message: string;
  writtenAt: string;
  /** Who wrote it or, in the list of what someone wrote, who it is about. */
  person: GitkutFriend;
  /** On the page, for everyone. */
  accepted: boolean;
};

export type GitkutTestimonialPage = {
  testimonials: GitkutTestimonial[];
  page: number;
  pageSize: number;
  total: number;
};

export type GitkutOwnTestimonials = {
  /** Waiting for the person's answer. */
  waiting: GitkutTestimonial[];
  shown: GitkutTestimonial[];
  /** The ones they wrote about others. */
  written: GitkutTestimonial[];
};

/** What helps someone write about a friend. */
export type GitkutTestimonialDraft = {
  /** What they had written before. */
  testimonial: GitkutTestimonial | null;
  lastScrap: { message: string; authorName: string } | null;
};

/**
 * What can be done with a testimonial. Each action resolves to a message for the
 * reader when it fails, and to an empty string when it worked.
 */
export type TestimonialActions = {
  accept?: (testimonial: GitkutTestimonial) => Promise<string>;
  /** Refuses one that waits, or takes one off the page. */
  decline?: (testimonial: GitkutTestimonial) => Promise<string>;
  /** Deletes one the person wrote. */
  remove?: (testimonial: GitkutTestimonial) => Promise<string>;
  report?: (testimonial: GitkutTestimonial, reason: ReportReason) => Promise<string>;
};
