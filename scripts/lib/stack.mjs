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

export async function startStack({ timeoutMs = 240_000, allowSignup = "false" } = {}) {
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

  // The web is ready when the dev server answers; the server when its health check does.
  for (const [url, ok] of [
    [serverUrl + "/", (r) => r.ok],
    [webUrl + "/contato", (r) => r.ok],
  ]) {
    for (let i = 0; ; i += 1) {
      try {
        if (ok(await fetch(url))) {
          break;
        }
      } catch {
        // not up yet
      }
      if (i > 120) {
        await stop();
        throw new Error(`Sem resposta de ${url}`);
      }
      await sleep(500);
    }
  }

  const seeded = await seedPosts();
  return { webUrl, serverUrl, seeded, stop };
}
