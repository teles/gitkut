import { http, HttpResponse } from "msw";
import { gitkutProfileFixture } from "./fixtures/profile";
import { gitkutReposFixture } from "./fixtures/repos";
import { gitkutScrapPageFixture } from "./fixtures/scraps";
import { gitkutMeFixture, gitkutUserFixture } from "./fixtures/user";

export const handlers = [
  http.get("*/api/me", () => {
    return HttpResponse.json(gitkutMeFixture);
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
    });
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
  http.post("*/api/scrapbook/seen", () => {
    return HttpResponse.json({ ok: true, seenAt: new Date().toISOString() });
  }),
  http.post("*/auth/logout", () => {
    return HttpResponse.json({ ok: true });
  }),
];
