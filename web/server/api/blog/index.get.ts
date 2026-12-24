import { toBlogSummary } from "../../../src/utils/blog";

export default defineEventHandler(async (event) =>
  (await blogEntries(blogLocale(event))).map(toBlogSummary),
);
