import { describe, expect, it } from "vitest";
import { gitkutProfileFixture } from "../mocks/fixtures/profile";
import {
  acceptTestimonial,
  cancelInvite,
  declineTestimonial,
  deleteAccount,
  deleteNews,
  deleteScrap,
  deleteTestimonial,
  editNews,
  getBlocked,
  getEditableProfile,
  getFriendRequests,
  getFriends,
  getFriendship,
  getFriendSuggestions,
  getInvites,
  getMe,
  getMyFriends,
  getNews,
  getProfileNews,
  getPublicProfile,
  getReadme,
  getSentRequests,
  getLinkSuggestions,
  getOwnTestimonials,
  getReports,
  getTestimonialDraft,
  getTestimonials,
  getRepos,
  getScraps,
  giveCompliments,
  GitkutApiError,
  invitePerson,
  logout,
  markScrapsSeen,
  postScrap,
  removeFriendship,
  reportNews,
  reportScrap,
  reportTestimonial,
  requestFriendship,
  resolveReport,
  saveLanguage,
  saveProfile,
  setBlocked,
  setScrapOnReadme,
  setShowReadme,
  setWhoCanWrite,
  tellNews,
  writeTestimonial,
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
    ["getSentRequests", () => getSentRequests({ apiUrl })],
    ["getFriendSuggestions", () => getFriendSuggestions({ apiUrl })],
    ["getNews", () => getNews({ apiUrl })],
    ["getProfileNews", () => getProfileNews(slug, { apiUrl })],
    ["getInvites", () => getInvites({ apiUrl })],
    ["invitePerson", () => invitePerson("ada", apiUrl)],
    ["getReadme", () => getReadme(slug, { apiUrl })],
    ["getBlocked", () => getBlocked({ apiUrl })],
    ["getReports", () => getReports({ apiUrl })],
    ["getTestimonials", () => getTestimonials(slug, { apiUrl })],
    ["getLinkSuggestions", () => getLinkSuggestions({ apiUrl })],
    ["getOwnTestimonials", () => getOwnTestimonials({ apiUrl })],
    ["getTestimonialDraft", () => getTestimonialDraft(slug, { apiUrl })],
    ["postScrap", () => postScrap(slug, "Oi!", apiUrl)],
    ["requestFriendship", () => requestFriendship(slug, apiUrl)],
    [
      "giveCompliments",
      () => giveCompliments(slug, { trusty: 3, cool: 0, sexy: 1 }, apiUrl),
    ],
    ["setShowReadme", () => setShowReadme(true, apiUrl)],
    ["setWhoCanWrite", () => setWhoCanWrite("friends", apiUrl)],
  ])("answers %s", async (_name, call) => {
    expect(await call()).toBeTruthy();
  });

  it("accepts what gives nothing back", async () => {
    await deleteScrap("scrap-1", apiUrl);
    await markScrapsSeen(apiUrl);
    await reportScrap("scrap-1", "spam", apiUrl);
    await setScrapOnReadme("scrap-1", true, apiUrl);
    await setScrapOnReadme("scrap-1", false, apiUrl);
    await tellNews(1, "It is out!", apiUrl);
    await reportNews("news-1", "spam", apiUrl);
    await resolveReport({ kind: "news", id: "news-9" }, "keep", apiUrl);
    await editNews("news-1", "It is out now!", apiUrl);
    await deleteNews(apiUrl);
    await cancelInvite("ada", apiUrl);
    await setBlocked("mona", true, apiUrl);
    await setBlocked("mona", false, apiUrl);
    await resolveReport({ kind: "scrap", id: "scrap-1" }, "keep", apiUrl);
    await writeTestimonial(slug, "Good people.", apiUrl);
    await acceptTestimonial({ id: "testimonial-1", writtenAt: "now" }, apiUrl);
    await declineTestimonial("testimonial-1", apiUrl);
    await reportTestimonial("testimonial-1", "spam", apiUrl);
    await deleteTestimonial("testimonial-1", apiUrl);
    await deleteAccount("teles", apiUrl);
    await removeFriendship(slug, apiUrl);
    await saveLanguage("pt-BR", apiUrl);
    await saveProfile(
      {
        displayName: "Teles",
        bio: "",
        mood: "No embalo",
        currentlyHackingOn: "",
        featuredRepoIds: [],
        links: [],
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
