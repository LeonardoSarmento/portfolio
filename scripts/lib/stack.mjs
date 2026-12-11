// Starts the REAL local stack for proofs: `alchemy dev` (server Worker on :3000, web, local D1 with
// the migrations applied) and seeds the posts. Nothing is mocked. Sign-up stays closed.
import { spawn, spawnSync } from "node:child_process";
import { createConnection } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";

import { seedPosts } from "./seed-posts.mjs";

// eslint-disable-next-line no-control-regex
const ANSI = /\u001B\[[0-9;]*m/g;

// The web must be on 3001: it is the CORS_ORIGIN the server trusts. Alchemy masks that URL in its
// log (it matches a secret), so the port is fixed here instead of being read from the log.
const WEB_URL = "http://localhost:3001";

function portInUse(port) {
  return new Promise((resolve) => {
    const socket = createConnection({ port, host: "127.0.0.1" });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

/**
 * `PROVE_WEB_URL=http://localhost:3001 PROVE_SERVER_URL=http://localhost:3000` points a proof at a stack that
 * is already running (a dev server) instead of starting one. Only for proofs that do not need the
 * author account or a clean database: those start their own stack.
 */
export async function startStack({ timeoutMs = 240_000, allowSignup = "false" } = {}) {
  if (process.env.PROVE_WEB_URL) {
    return { webUrl: process.env.PROVE_WEB_URL, serverUrl: process.env.PROVE_SERVER_URL ?? "http://localhost:3000", stop: async () => {} };
  }
  for (const port of [3000, 3001]) {
    if (await portInUse(port)) {
      throw new Error(`A porta ${port} já está em uso. Encerre o outro servidor de desenvolvimento e rode de novo.`);
    }
  }
  // ALLOW_SIGNUP is forced (off by default) so a local .env can never open sign-up during a proof.
  const child = spawn("pnpm", ["dev:infra"], {
    shell: true,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, ALLOW_SIGNUP: allowSignup },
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
    for (let i = 0; i < 60 && ((await portInUse(3000)) || (await portInUse(3001))); i += 1) {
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
  return { webUrl, serverUrl, seeded, stop };
}
