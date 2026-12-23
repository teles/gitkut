import { describe, expect, it } from "vitest";
import { gitkutProfileFixture } from "../mocks/fixtures/profile";
import {
  deleteScrap,
  getEditableProfile,
  getFriendRequests,
  getFriends,
  getFriendship,
  getFriendSuggestions,
  getMe,
  getMyFriends,
  getPublicProfile,
  getRepos,
  getScraps,
  GitkutApiError,
  logout,
  markScrapsSeen,
  postScrap,
  removeFriendship,
  requestFriendship,
  saveLanguage,
  saveProfile,
  setWhoCanWrite,
} from "./gitkutApi";

const apiUrl = "https://api.test";
const { slug } = gitkutProfileFixture;

// Storybook and these tests share one mocked API. Its answers have to be ones
// the API client accepts, or the stories show what the site never would.
describe("the mocked API", () => {
  it.each<[string, () => Promise<unknown>]>([
    ["getMe", () => getMe({ apiUrl })],
    ["getRepos", () => getRepos({ apiUrl })],
    ["getPublicProfile", () => getPublicProfile(slug, apiUrl)],
    ["getEditableProfile", () => getEditableProfile({ apiUrl })],
    ["getScraps", () => getScraps(slug, { apiUrl })],
    ["getFriends", () => getFriends(slug, { apiUrl })],
    ["getMyFriends", () => getMyFriends({ apiUrl })],
    ["getFriendship", () => getFriendship(slug, { apiUrl })],
    ["getFriendRequests", () => getFriendRequests({ apiUrl })],
    ["getFriendSuggestions", () => getFriendSuggestions({ apiUrl })],
    ["postScrap", () => postScrap(slug, "Oi!", apiUrl)],
    ["requestFriendship", () => requestFriendship(slug, apiUrl)],
    ["setWhoCanWrite", () => setWhoCanWrite("friends", apiUrl)],
  ])("answers %s", async (_name, call) => {
    expect(await call()).toBeTruthy();
  });

  it("accepts what gives nothing back", async () => {
    await deleteScrap("scrap-1", apiUrl);
    await markScrapsSeen(apiUrl);
    await removeFriendship(slug, apiUrl);
    await saveLanguage("pt-BR", apiUrl);
    await saveProfile(
      {
        displayName: "Teles",
        bio: "",
        mood: "No embalo",
        currentlyHackingOn: "",
        featuredRepoIds: [],
      },
      apiUrl,
    );
    await logout(apiUrl);
  });

  it("knows a single public profile", async () => {
    await expect(getPublicProfile("nobody", apiUrl)).rejects.toMatchObject({
      status: 404,
    });
    await expect(getPublicProfile("nobody", apiUrl)).rejects.toThrow(GitkutApiError);
  });
});
