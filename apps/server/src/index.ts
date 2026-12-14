import { trpcServer } from "@hono/trpc-server";
import { appRouter } from "@portfolio/api/routers/index";
import { pruneEvents } from "@portfolio/api/services/analytics";
import { initLogger } from "evlog";
import { createAxiomDrain } from "evlog/axiom";
import { createAuthMiddleware } from "evlog/better-auth";
import type { BetterAuthInstance } from "evlog/better-auth";
import { evlog } from "evlog/hono";
import type { EvlogVariables } from "evlog/hono";
import { Hono } from "hono";
import { cors } from "hono/cors";

import { createContext } from "./context/create-context";
import { ENV } from "./env.server";
import { aboutPhotoRoutes } from "./routes/about-photos";
import { attachmentRoutes } from "./routes/attachments";
import { runGithubSync } from "./routes/github-sync";
import { runInstagramSync } from "./routes/instagram-sync";
import { settingsAvatarRoutes } from "./routes/settings-avatar";
import { createAuth } from "./services/auth";
import { getDb } from "./services/db";

initLogger({
  env: { service: "portfolio-server" },
});

const identifyUser = createAuthMiddleware(createAuth() as BetterAuthInstance, {
  exclude: ["/api/auth/**"],
  maskEmail: true,
});

const app = new Hono<EvlogVariables>();

// Without Axiom's keys (local development leaves them empty on purpose) there is nowhere to send the logs: the drain
// is not attached, instead of warning "Missing dataset or apiKey" on every request. Logs still print to the console.
const axiomConfigured = Boolean(ENV.AXIOM_API_KEY && ENV.AXIOM_DATASET);
app.use(evlog(axiomConfigured ? { drain: createAxiomDrain() } : {}));
app.use("*", async (c, next) => {
  await identifyUser(c.get("log"), c.req.raw.headers, c.req.path);
  await next();
});

app.use(
  "/*",
  cors({
    origin: ENV.CORS_ORIGIN,
    allowMethods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

app.on(["POST", "GET"], "/api/auth/*", (c) => createAuth().handler(c.req.raw));

app.route("/", attachmentRoutes);
app.route("/", aboutPhotoRoutes);
app.route("/", settingsAvatarRoutes);

app.use(
  "/trpc/*",
  trpcServer({
    endpoint: "/trpc",
    router: appRouter,
    createContext: (_opts, context) => {
      return createContext({ context });
    },
  }),
);

app.get("/", (c) => {
  return c.text("OK");
});

export default {
  fetch: app.fetch,
  scheduled: (_controller: ScheduledController, _env: unknown, ctx: ExecutionContext) => {
    ctx.waitUntil(runInstagramSync());
    ctx.waitUntil(runGithubSync());
    // Daily: analytics older than the retention go (ADR 0040).
    ctx.waitUntil(pruneEvents(getDb()).catch(() => 0));
  },
};
