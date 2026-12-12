import { trpcServer } from "@hono/trpc-server";
import { appRouter } from "@portfolio/api/routers/index";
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
import { runInstagramSync } from "./routes/instagram-sync";
import { settingsAvatarRoutes } from "./routes/settings-avatar";
import { createAuth } from "./services/auth";

initLogger({
  env: { service: "portfolio-server" },
});

const identifyUser = createAuthMiddleware(createAuth() as BetterAuthInstance, {
  exclude: ["/api/auth/**"],
  maskEmail: true,
});

const app = new Hono<EvlogVariables>();

app.use(evlog({ drain: createAxiomDrain() }));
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
  },
};
