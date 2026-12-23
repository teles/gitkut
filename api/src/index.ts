import { createApp } from "./app.js";
import { renderProfileCard } from "./cardImage.js";
import { configFromRecord, type WorkerBindings } from "./config.js";

export default {
  fetch(request: Request, env: WorkerBindings, context: ExecutionContext) {
    const config = configFromRecord(env);
    const app = createApp(config, { renderCard: renderProfileCard });

    return app.fetch(request, env, context);
  },
};
