import { syncFeed } from "@portfolio/api/services/instagram";
import { log } from "evlog";

import { ENV } from "../env.server";
import { getDb } from "../services/db";

/** Cron handler: one sync, logged. Never throws, so a bad day on Instagram does not fail the Worker. */
export async function runInstagramSync() {
  try {
    const result = await syncFeed(getDb(), { seedToken: String(ENV.INSTAGRAM_ACCESS_TOKEN ?? "") });
    log.info({ service: "portfolio-server", action: "instagram.sync", ...result });
    return result;
  } catch (error) {
    log.error({ service: "portfolio-server", action: "instagram.sync", ok: false, error: error instanceof Error ? error.message : "erro desconhecido" });
    return { ok: false as const, reason: "failed" as const };
  }
}
