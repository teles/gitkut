import { setupServer } from "msw/node";
import { handlers } from "./handlers";

/** The mocked API of Storybook, for the tests, which run in Node. */
export const server = setupServer(...handlers);
