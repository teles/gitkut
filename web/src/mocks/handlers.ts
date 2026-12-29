import { http, HttpResponse } from "msw";
import type { GitkutCompliments } from "../types/gitkut";
import {
  gitkutFriendPageFixture,
  gitkutFriendRequestsFixture,
  gitkutFriendshipFixture,
  gitkutFriendSuggestionsFixture,
  gitkutInvitesFixture,
  gitkutSentRequestsFixture,
} from "./fixtures/friends";
import { gitkutEditableProfileFixture, gitkutProfileFixture } from "./fixtures/profile";
import { gitkutBlockedFixture, gitkutReportsFixture } from "./fixtures/safety";
import { gitkutNewsFixture } from "./fixtures/news";
import { gitkutReadmeFixture } from "./fixtures/readme";
import { gitkutReposFixture } from "./fixtures/repos";
import { gitkutScrapPageFixture } from "./fixtures/scraps";
import {
  gitkutOwnTestimonialsFixture,
  gitkutTestimonialDraftFixture,
  gitkutTestimonialPageFixture,
} from "./fixtures/testimonials";
import { gitkutMeFixture, gitkutUserFixture } from "./fixtures/user";

export const handlers = [
  http.get("*/api/me", () => {
    return HttpResponse.json(gitkutMeFixture);
  }),
  http.get("*/api/profile", () => {
    const { githubName, bio, ...profile } = gitkutEditableProfileFixture;

    return HttpResponse.json({ ...profile, name: githubName, gitkutBio: bio });
  }),
  http.get("*/api/profile/links/suggestions", () => {
    return HttpResponse.json({ links: ["https://dev.to/teles"] });
  }),
  http.post("*/api/profile/language", async ({ request }) => {
    return HttpResponse.json((await request.json()) as { locale: string });
  }),
  http.post("*/api/profile", () => {
    return HttpResponse.json({ ok: true });
  }),
  http.get("*/api/repos", () => {
    return HttpResponse.json(gitkutReposFixture);
  }),
  http.get("*/api/profiles/:slug", ({ params }) => {
    if (params.slug !== gitkutProfileFixture.slug) {
      return HttpResponse.json(
        { error: "Public profile was not found." },
        { status: 404 },
      );
    }

    return HttpResponse.json({
      profile: gitkutProfileFixture,
      user: {
        ...gitkutUserFixture,
        name: gitkutProfileFixture.displayName,
        bio: gitkutProfileFixture.gitkutBio,
      },
      repos: gitkutReposFixture,
      featuredRepos: gitkutReposFixture.slice(4, 7),
      repoStats: { stars: 850, mainLanguage: "TypeScript" },
      compliments: { trusty: 3, cool: 2, sexy: 1 },
    });
  }),
  http.get("*/api/profiles/:slug/readme", () => {
    return HttpResponse.json({ readme: gitkutReadmeFixture });
  }),
  http.get("*/api/news", () => {
    return HttpResponse.json(gitkutNewsFixture);
  }),
  http.post("*/api/news", () => {
    return HttpResponse.json({ ok: true }, { status: 201 });
  }),
  http.get("*/api/profiles/:slug/news", () => {
    return HttpResponse.json({ news: gitkutNewsFixture.news[0] });
  }),
  http.post("*/api/news/:id", () => {
    return HttpResponse.json({ ok: true });
  }),
  http.post("*/api/news/:id/report", () => {
    return HttpResponse.json({ ok: true }, { status: 201 });
  }),
  http.delete("*/api/news", () => {
    return HttpResponse.json({ ok: true });
  }),
  http.get("*/api/invites", () => {
    return HttpResponse.json({ invites: gitkutInvitesFixture });
  }),
  http.post("*/api/invites", async ({ request }) => {
    const { username } = (await request.json()) as { username: string };

    return HttpResponse.json({ status: "invited", username }, { status: 201 });
  }),
  http.delete("*/api/invites/:username", () => {
    return HttpResponse.json({ ok: true });
  }),
  http.get("*/api/profiles/:slug/scraps", () => {
    return HttpResponse.json(gitkutScrapPageFixture);
  }),
  http.post("*/api/profiles/:slug/scraps", async ({ request }) => {
    const body = (await request.json()) as { message?: string };

    return HttpResponse.json(
      {
        scrap: {
          id: `scrap-${Date.now()}`,
          authorName: gitkutMeFixture.name ?? gitkutMeFixture.username,
          authorUsername: gitkutMeFixture.username,
          authorAvatarUrl: gitkutMeFixture.avatarUrl,
          authorSlug: gitkutMeFixture.slug,
          message: body.message ?? "",
          createdAt: new Date().toISOString(),
        },
      },
      { status: 201 },
    );
  }),
  http.delete("*/api/scraps/:id", () => {
    return HttpResponse.json({ ok: true });
  }),
  http.post("*/api/scraps/:id/report", () => {
    return HttpResponse.json({ ok: true }, { status: 201 });
  }),
  http.post("*/api/scraps/:id/readme", () => {
    return HttpResponse.json({ onReadme: true });
  }),
  http.delete("*/api/scraps/:id/readme", () => {
    return HttpResponse.json({ onReadme: false });
  }),
  http.get("*/api/blocks", () => {
    return HttpResponse.json({ blocked: gitkutBlockedFixture });
  }),
  http.post("*/api/blocks/:username", () => {
    return HttpResponse.json({ blocked: true });
  }),
  http.delete("*/api/blocks/:username", () => {
    return HttpResponse.json({ blocked: false });
  }),
  http.delete("*/api/account", () => {
    return HttpResponse.json({ ok: true });
  }),
  http.get("*/api/moderation/reports", () => {
    const [scrap, testimonial, news] = gitkutReportsFixture;

    return HttpResponse.json({
      reports: [{ ...scrap, scrapId: scrap?.id }],
      testimonials: [{ ...testimonial, testimonialId: testimonial?.id }],
      news: [{ ...news, newsId: news?.id }],
    });
  }),
  http.post("*/api/moderation/:kind/:id", () => {
    return HttpResponse.json({ ok: true });
  }),
  http.get("*/api/testimonials", () => {
    return HttpResponse.json(gitkutOwnTestimonialsFixture);
  }),
  http.get("*/api/profiles/:slug/testimonials", () => {
    return HttpResponse.json(gitkutTestimonialPageFixture);
  }),
  http.get("*/api/profiles/:slug/testimonial", () => {
    return HttpResponse.json(gitkutTestimonialDraftFixture);
  }),
  http.post("*/api/profiles/:slug/testimonial", () => {
    return HttpResponse.json({ ok: true }, { status: 201 });
  }),
  http.post("*/api/testimonials/:id/:action", () => {
    return HttpResponse.json({ ok: true });
  }),
  http.delete("*/api/testimonials/:id", () => {
    return HttpResponse.json({ ok: true });
  }),
  http.post("*/api/scrapbook/seen", () => {
    return HttpResponse.json({ ok: true, seenAt: new Date().toISOString() });
  }),
  http.get("*/api/profiles/:slug/friends", () => {
    return HttpResponse.json(gitkutFriendPageFixture);
  }),
  http.get("*/api/profiles/:slug/friendship", () => {
    return HttpResponse.json(gitkutFriendshipFixture);
  }),
  http.post("*/api/profiles/:slug/compliments", async ({ request }) => {
    const given = (await request.json()) as GitkutCompliments;

    return HttpResponse.json({ given, received: given });
  }),
  http.post("*/api/profiles/:slug/friendship", () => {
    return HttpResponse.json({ relation: "sent", since: null }, { status: 201 });
  }),
  http.delete("*/api/profiles/:slug/friendship", () => {
    return HttpResponse.json({ relation: "none" });
  }),
  http.get("*/api/friends", () => {
    return HttpResponse.json(gitkutFriendPageFixture);
  }),
  http.get("*/api/friends/requests", () => {
    return HttpResponse.json({ requests: gitkutFriendRequestsFixture });
  }),
  http.get("*/api/friends/requests/sent", () => {
    return HttpResponse.json(gitkutSentRequestsFixture);
  }),
  http.get("*/api/friends/suggestions", () => {
    return HttpResponse.json(gitkutFriendSuggestionsFixture);
  }),
  http.post("*/api/scrapbook/settings", async ({ request }) => {
    const body = (await request.json()) as { whoCanWrite?: string };

    return HttpResponse.json({ whoCanWrite: body.whoCanWrite ?? "anyone" });
  }),
  http.post("*/api/profile/readme", async ({ request }) => {
    const body = (await request.json()) as { show?: boolean };

    return HttpResponse.json({ showReadme: body.show !== false });
  }),
  http.post("*/auth/logout", () => {
    return HttpResponse.json({ ok: true });
  }),
];
