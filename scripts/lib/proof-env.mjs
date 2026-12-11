// Where the e2e proofs run: their own ports and their own local state (D1 and R2), so a proof never
// touches a dev server (3000/3001, packages/infra/.alchemy) or any other project that is already
// listening. The pair (server, web = base, base + 1) is the first free one from 4300 upward (away from the usual dev ports), in steps of
// 10, checked on both IPv4 and IPv6 (Vite listens on ::1). `PROVE_PORT_BASE=3200` forces a pair;
// `PROVE_PORT_BASE=3000` uses the dev ports and the dev state (then the dev server must be stopped).
import { createConnection } from "node:net";
import { resolve } from "node:path";

/** True when something accepts connections on the port, on either loopback address. */
export async function portInUse(port) {
  for (const host of ["127.0.0.1", "::1"]) {
    const taken = await new Promise((done) => {
      const socket = createConnection({ port, host });
      socket.once("connect", () => {
        socket.destroy();
        done(true);
      });
      socket.once("error", () => done(false));
    });
    if (taken) {
      return true;
    }
  }
  return false;
}

async function pickBase() {
  if (process.env.PROVE_PORT_BASE) {
    return Number(process.env.PROVE_PORT_BASE);
  }
  for (let base = 4300; base < 4500; base += 10) {
    if (!(await portInUse(base)) && !(await portInUse(base + 1))) {
      return base;
    }
  }
  throw new Error("Nenhum par de portas livre entre 4300 e 4499 para a pilha da prova.");
}

const base = await pickBase();

export const SERVER_PORT = base;
export const WEB_PORT = base + 1;
/** Absolute, because alchemy runs from packages/infra. The dev ports keep the dev state folder. */
export const ALCHEMY_DIR = resolve("packages/infra", base === 3000 ? ".alchemy" : `.alchemy-proof-${base}`);
