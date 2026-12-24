import { toBlogSummary, type BlogPost } from "../../../src/utils/blog";

export default defineEventHandler(async (event): Promise<BlogPost> => {
  const entries = await blogEntries(blogLocale(event));
  const index = entries.findIndex(({ slug }) => slug === getRouterParam(event, "slug"));
  const entry = entries[index];

  if (!entry) {
    throw createError({ statusCode: 404, statusMessage: "Post not found" });
  }

  const newer = entries[index - 1];
  const older = entries[index + 1];

  return {
    ...toBlogSummary(entry),
    html: renderBlogBody(entry.body),
    older: older ? toBlogSummary(older) : null,
    newer: newer ? toBlogSummary(newer) : null,
  };
});
