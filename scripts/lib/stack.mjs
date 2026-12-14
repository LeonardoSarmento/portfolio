// Starts the REAL local stack for proofs: `alchemy dev` (server Worker and web on their own ports and state, see proof-env.mjs; local D1 with
// the migrations applied) and seeds the posts. Nothing is mocked. Sign-up stays closed.
import { spawn, spawnSync } from "node:child_process";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { ALCHEMY_DIR, portInUse, SERVER_PORT, WEB_PORT } from "./proof-env.mjs";
import { seedPosts } from "./seed-posts.mjs";

// eslint-disable-next-line no-control-regex
const ANSI = /\u001B\[[0-9;]*m/g;

// The web's port is the CORS_ORIGIN the server trusts. Alchemy masks that URL in its log (it matches a
// secret), so the port is fixed here (see proof-env.mjs) instead of being read from the log.
const WEB_URL = `http://localhost:${WEB_PORT}`;

/**
 * `PROVE_WEB_URL=http://localhost:3101 PROVE_SERVER_URL=http://localhost:3100` points a proof at a stack that
 * is already running (a dev server) instead of starting one. Only for proofs that do not need the
 * author account or a clean database: those start their own stack.
 */
export async function startStack({ timeoutMs = 240_000, allowSignup = "false" } = {}) {
  if (process.env.PROVE_WEB_URL) {
    return { webUrl: process.env.PROVE_WEB_URL, serverUrl: process.env.PROVE_SERVER_URL ?? `http://localhost:${SERVER_PORT}`, stop: async () => {} };
  }
  for (const port of [SERVER_PORT, WEB_PORT]) {
    if (await portInUse(port)) {
      throw new Error(`A porta ${port} já está em uso. Encerre o outro servidor de desenvolvimento e rode de novo.`);
    }
  }
  // ALLOW_SIGNUP is forced (off by default) so a local .env can never open sign-up during a proof.
  const child = spawn("pnpm", ["dev:infra"], {
    shell: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      ALLOW_SIGNUP: allowSignup,
      SERVER_PORT: String(SERVER_PORT),
      WEB_PORT: String(WEB_PORT),
      CORS_ORIGIN: process.env.PROVE_CORS_ORIGIN ?? WEB_URL,
      ALCHEMY_DIR,
      VITE_CACHE_DIR: join(ALCHEMY_DIR, "vite-cache"),
    },
  });
  const lines = [];
  const webUrl = WEB_URL;
  let serverUrl;
  let exited = false;
  child.on("exit", () => {
    exited = true;
  });
  const onData = (chunk) => {
    for (const line of chunk.toString().replaceAll(ANSI, "").split(/\r?\n/)) {
      if (!line.trim()) {
        continue;
      }
      lines.push(line);
      serverUrl ??= /\[server\] ready at (http:\/\/localhost:\d+)/.exec(line)?.[1];
    }
  };
  child.stdout.on("data", onData);
  child.stderr.on("data", onData);

  // Kills the whole tree, then waits until both ports are really free: the runtime takes a moment
  // to release them, and the next run (or the next stack in the same script) would trip on that.
  const stop = async () => {
    spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore" });
    for (let i = 0; i < 60 && ((await portInUse(SERVER_PORT)) || (await portInUse(WEB_PORT))); i += 1) {
      await sleep(500);
    }
  };

  // Ctrl+C must not leave the workerd runtime behind.
  process.once("SIGINT", async () => {
    await stop();
    process.exit(130);
  });

  const deadline = Date.now() + timeoutMs;
  while (!serverUrl) {
    if (exited || Date.now() > deadline) {
      await stop();
      throw new Error(
        `A pilha não subiu (${exited ? "o processo terminou" : "tempo esgotado"}):\n${lines.slice(-25).join("\n")}`,
      );
    }
    await sleep(500);
  }

  // The web is ready when the dev server answers; the server when its health check does. Every
  // probe has its own timeout: a dev server that accepts the connection but never answers (a
  // stuck dependency optimizer, for example) must fail loudly, not hang the run forever.
  const readyDeadline = Date.now() + 120_000;
  for (const [name, url, ok] of [
    ["servidor", serverUrl + "/", (r) => r.ok],
    ["web", webUrl + "/contato", (r) => r.ok],
  ]) {
    for (;;) {
      try {
        if (ok(await fetch(url, { signal: AbortSignal.timeout(10_000) }))) {
          break;
        }
      } catch {
        // not up yet, or slow: try again until the deadline
      }
      if (Date.now() > readyDeadline) {
        await stop();
        throw new Error(
          `O ${name} (${url}) não respondeu a tempo. Últimas linhas do alchemy:\n${lines.slice(-15).join("\n")}`,
        );
      }
      await sleep(500);
    }
  }

  const seeded = await seedPosts();
  return { webUrl, serverUrl, seeded, stop, logs: () => lines.slice(-60) };
}
