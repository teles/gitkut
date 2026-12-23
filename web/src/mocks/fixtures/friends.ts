import type {
  GitkutFriend,
  GitkutFriendPage,
  GitkutFriendRequest,
  GitkutFriendship,
  GitkutFriendSuggestions,
  GitkutInvite,
  GitkutSentRequests,
} from "../../types/gitkut";

function friend(username: string, name: string, id: number): GitkutFriend {
  return {
    username,
    name,
    avatarUrl: `https://avatars.githubusercontent.com/u/${id}?v=4`,
    slug: username,
  };
}

export const gitkutFriendsFixture: GitkutFriend[] = [
  friend("ada", "Ada Lovelace", 1001),
  friend("bruno", "Bruno Souza", 1002),
  friend("carla", "Carla Dias", 1003),
  friend("diego", "Diego Lima", 1004),
  friend("elis", "Elis Ramos", 1005),
  friend("fabio", "Fábio Nunes", 1006),
  friend("gabi", "Gabi Rocha", 1007),
  friend("hugo", "Hugo Alves", 1008),
  friend("iris", "Íris Costa", 1009),
];

export const gitkutFriendPageFixture: GitkutFriendPage = {
  friends: gitkutFriendsFixture,
  page: 1,
  pageSize: 24,
  total: 31,
};

export const gitkutFriendshipFixture: GitkutFriendship = {
  relation: "none",
  since: null,
  inCommon: {
    total: 2,
    friends: [gitkutFriendsFixture[0]!, gitkutFriendsFixture[1]!],
  },
};

export const gitkutFriendRequestsFixture: GitkutFriendRequest[] = [
  {
    ...friend("ksato", "Kenji Sato", 2001),
    createdAt: "2026-12-17T15:00:00Z",
    friendsInCommon: 3,
  },
  {
    ...friend("lu", "Luiza Prado", 2002),
    createdAt: "2026-12-15T09:30:00Z",
    friendsInCommon: 0,
  },
];

export const gitkutFriendSuggestionsFixture: GitkutFriendSuggestions = {
  suggestions: [
    { ...friend("mona", "Mona Lisa", 3001), reason: "mutual" },
    { ...friend("octocat", "The Octocat", 583231), reason: "following" },
    { ...friend("hubot", "Hubot", 480938), reason: "follower" },
  ],
  total: 3,
  followingNotOnGitkut: 94,
  unavailable: false,
};

export const gitkutInvitesFixture: GitkutInvite[] = [
  {
    username: "gaearon",
    name: "Dan",
    avatarUrl: "https://avatars.githubusercontent.com/u/810438?v=4",
    createdAt: "2026-12-20T12:00:00Z",
  },
];

export const gitkutSentRequestsFixture: GitkutSentRequests = {
  requests: [
    { ...friend("rafa", "Rafa Melo", 2003), createdAt: "2026-12-23T18:00:00Z" },
    { ...friend("tina", "Tina Reis", 2004), createdAt: "2026-12-20T10:00:00Z" },
  ],
  total: 2,
};
