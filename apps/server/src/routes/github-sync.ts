import { syncGithub } from "@portfolio/api/services/github";
import { log } from "evlog";

import { ENV } from "../env.server";
import { getDb } from "../services/db";

/** Cron handler: one sync of the GitHub profile, logged. Never throws, so a bad day on GitHub does not fail the Worker. */
export async function runGithubSync() {
  try {
    const result = await syncGithub(getDb(), { token: String(ENV.GITHUB_TOKEN ?? "") || undefined });
    log.info({ service: "portfolio-server", action: "github.sync", ...result });
    return result;
  } catch (error) {
    log.error({ service: "portfolio-server", action: "github.sync", ok: false, error: error instanceof Error ? error.message : "erro desconhecido" });
    return { ok: false as const, reason: "failed" as const };
  }
}
