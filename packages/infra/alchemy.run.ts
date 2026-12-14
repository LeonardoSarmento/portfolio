import * as Axiom from "@alchemy.run/axiom";
import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
import "varlock/auto-load";

export const db = Cloudflare.D1.Database("database", {
  migrations: "../../packages/db/src/migrations",
});

/** Post files and images, and covers (decision 11: R2). Dev uses the local R2 simulator: no credentials. */
export const attachments = Cloudflare.R2.Bucket("attachments");

/** `alchemy dev` stages (`dev_<user>`) log locally; other stages ship logs to Axiom only when `AXIOM=on` (needs an Axiom profile). */
const isDevStage = (stage: string) => stage.startsWith("dev") || process.env.AXIOM !== "on";

export const observability = Effect.gen(function* () {
  const { stage } = yield* Alchemy.Stack;
  if (isDevStage(stage)) {
    // No dataset or token, so no Axiom credentials are needed to run `pnpm dev`. Empty values
    // read as "not configured": the drain warns and keeps going without sending.
    return {
      dataset: undefined,
      runtimeEnv: { AXIOM_API_KEY: "", AXIOM_DATASET: "", AXIOM_EDGE_URL: "" },
    };
  }
  const datasetName = `portfolio-${stage}-logs`;

  const dataset = yield* Axiom.Dataset("logs", {
    name: datasetName,
    kind: "axiom:events:v1",
    description: "portfolio application logs",
  });
  const ingest = yield* Axiom.ApiToken("logs-ingest", {
    name: `portfolio-${stage}-logs-ingest`,
    datasetCapabilities: {
      [datasetName]: {
        ingest: ["create"],
      },
    },
  });

  return {
    dataset,
    runtimeEnv: {
      AXIOM_API_KEY: ingest.token,
      AXIOM_DATASET: dataset.name,
      AXIOM_EDGE_URL: dataset.edgeDeploymentUrl,
    },
  };
});

export const observabilityEnv = observability.pipe(Effect.map(({ runtimeEnv }) => runtimeEnv));

export const observabilityBindings = {
  AXIOM_API_KEY: observabilityEnv.pipe(Effect.map(({ AXIOM_API_KEY }) => AXIOM_API_KEY)),
  AXIOM_DATASET: observabilityEnv.pipe(Effect.map(({ AXIOM_DATASET }) => AXIOM_DATASET)),
  AXIOM_EDGE_URL: observabilityEnv.pipe(Effect.map(({ AXIOM_EDGE_URL }) => AXIOM_EDGE_URL)),
};

/** Custom domains only on production (the zone leosarmento.com is in this Cloudflare account). */
const onProduction = process.env.PORTFOLIO_DOMAINS === "on";

export const server = Cloudflare.Worker("server", {
  ...(onProduction ? { domain: "api.leosarmento.com" } : {}),
  main: "../../apps/server/src/index.ts",
  /** Daily: renews the Instagram token when close to expiring and refreshes the cached feed. */
  crons: ["17 5 * * *"],
  compatibility: {
    flags: ["nodejs_compat"],
  },
  env: {
    DB: db,
    ATTACHMENTS: attachments,
    CORS_ORIGIN: Config.String("CORS_ORIGIN"),
    BETTER_AUTH_SECRET: Config.Redacted("BETTER_AUTH_SECRET"),
    BETTER_AUTH_URL: Cloudflare.Worker.URL,
    AUTHOR_EMAIL: Config.String("AUTHOR_EMAIL"),
    ALLOW_SIGNUP: Config.withDefault(Config.String("ALLOW_SIGNUP"), "false"),
    /** First long-lived Instagram token (secret). Optional: the cron stores and renews it in D1 from then on. */
    INSTAGRAM_ACCESS_TOKEN: Config.withDefault(Config.Redacted("INSTAGRAM_ACCESS_TOKEN"), Redacted.make("")),
    /** Optional GitHub token (secret, no scopes needed): the profile sync stops sharing the anonymous limit of the Worker's IP. */
    GITHUB_TOKEN: Config.withDefault(Config.Redacted("GITHUB_TOKEN"), Redacted.make("")),
    ...observabilityBindings,
  },
  dev: {
    // Overridable so a second stack (the e2e proofs) can run beside a dev server without clashing on ports.
    port: Number(process.env.SERVER_PORT ?? 3000),
  },
});

export type ServerEnv = Cloudflare.InferEnv<typeof server>;

export default Alchemy.Stack(
  "portfolio",
  {
    providers: Layer.mergeAll(Cloudflare.providers(), Axiom.providers()),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const observabilityResources = yield* observability;
    const serverWorker = yield* server;
    const webWorker = yield* Cloudflare.Website.Vite("web", {
      rootDir: "../../apps/web",
      ...(onProduction ? { domain: { name: "leosarmento.com", redirects: ["www.leosarmento.com"] } } : {}),
      compatibility: {
        flags: ["nodejs_compat", "global_fetch_strictly_public"],
      },
      env: {
        ...observabilityBindings,
        VITE_SERVER_URL: serverWorker.url.as<string>(),
      },
      dev: {
        port: Number(process.env.WEB_PORT ?? 3001),
      },
    });

    return {
      web: webWorker.url,
      server: serverWorker.url,
      axiomDataset: observabilityResources.dataset?.name,
    };
  }),
);
