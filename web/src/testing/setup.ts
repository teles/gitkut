import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "../mocks/server";

const unhandled: string[] = [];

beforeAll(() => {
  server.listen({
    onUnhandledRequest(request) {
      unhandled.push(`${request.method} ${request.url}`);

      throw new Error("The test made a request nobody mocked.");
    },
  });
});

afterEach(() => {
  server.resetHandlers();

  // The API client turns a failed request into its own error, which a test may
  // be expecting. So the test is failed here, whatever the code did with it.
  const requests = unhandled.splice(0);

  if (requests.length) {
    throw new Error(`Requests nobody mocked: ${requests.join(", ")}`);
  }
});

afterAll(() => {
  server.close();
});
