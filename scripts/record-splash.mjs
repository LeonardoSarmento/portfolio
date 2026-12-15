#!/usr/bin/env node
// Records the REAL welcome splash of the running app as a smooth video (the proof of how it moves).
//
// A browser screenshot takes ~80 ms, far too slow to film a 2-second animation directly. So the page is
// slowed down by SLOW: every CSS/Web-animation runs at 1/SLOW speed (CDP `Animation.setPlaybackRate`) and the
// page's own timers wait SLOW times longer. Frames are taken as fast as the browser gives them and stamped
// with their real time divided by SLOW, then ffmpeg lays them on a 60 fps timeline. Nothing is drawn by hand:
// every pixel is the app.
//
//   node scripts/record-splash.mjs [desktop|phone] [slow=6]
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

import { openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const kind = process.argv[2] === "phone" ? "phone" : "desktop";
const SLOW = Number(process.argv[3] ?? 40);
const out = "proof/splash";
const frames = `${out}/_frames-${kind}`;
rmSync(frames, { recursive: true, force: true });
mkdirSync(frames, { recursive: true });

const stack = await startStack();
const b = await openBrowser({ baseUrl: stack.webUrl, outDir: out, name: `rec-${kind}`, splash: true });
try {
  await (kind === "phone" ? b.viewport(390, 844, true) : b.viewport(1280, 800, false));
  // The page's timers wait SLOW times longer (the hand-off is scheduled with setTimeout).
  await b.send("Page.addScriptToEvaluateOnNewDocument", {
    source: `{ const st = window.setTimeout.bind(window); window.__slow = false; window.setTimeout = (f, d = 0, ...a) => st(f, window.__slow && d >= 200 && d <= 6000 ? d * ${SLOW} : d, ...a); }`,
  });
  await b.go("/", () => true);
  await sleep(1200);
  await b.send("Animation.enable");
  await b.send("Animation.setPlaybackRate", { playbackRate: 1 / SLOW });
  await b.evaluate(`window.__slow = true`);

  const shots = [];
  const t0 = Date.now();
  const eff = () => (Date.now() - t0) / 1000 / SLOW; // seconds of animation
  const snap = async () => {
    const r = await b.send("Page.captureScreenshot", { format: "jpeg", quality: 92 });
    const t = eff();
    const file = `${frames}/${String(shots.length).padStart(4, "0")}.jpg`;
    writeFileSync(file, Buffer.from(r.result.data, "base64"));
    shots.push({ file, t });
  };
  // 0.25 s of the closed envelope, then open it, then until the page is in place and the splash is gone.
  while (eff() < 0.25) {await snap();}
  await b.evaluate(`document.getElementById('splash-open').click()`);
  const done = Date.now();
  // until the page has finished growing (the splash's own clean-up timers run on the page's slowed clock, so they are not waited for)
  let grew = false;
  while (Date.now() - done < 3500 * SLOW) {
    const state = JSON.parse(await b.evaluate(`JSON.stringify({ phase: document.getElementById('splash')?.dataset.phase ?? 'gone', running: document.body.firstElementChild.getAnimations().filter((x) => x.playState === 'running').length })`));
    await snap();
    grew ||= state.phase === "emerging" && state.running > 0;
    if (state.phase === "gone" || state.phase === "done" || (grew && state.running === 0)) {break;}
  }
  const end = eff() + 0.6;
  while (eff() < end) {await snap();}

  const list = shots
    .map((s, i) => `file '${s.file.split("/").pop()}'\nduration ${Math.max(0.004, (shots[i + 1]?.t ?? s.t + 0.05) - s.t).toFixed(4)}`)
    .join("\n");
  writeFileSync(`${frames}/list.txt`, `${list}\nfile '${shots.at(-1).file.split("/").pop()}'\n`);
  const target = `${out}/splash-real-${kind}.mp4`;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", `${frames}/list.txt`, "-vf", "fps=60,format=yuv420p", "-c:v", "libx264", "-crf", "16", "-preset", "slow", target], { stdio: "inherit" });
  console.log("console:", JSON.stringify(b.consoleMessages.slice(0, 6)), JSON.stringify(b.consoleErrors.slice(0, 3)));
  console.log(`${shots.length} quadros (≈${(shots.length / ((shots.at(-1).t) || 1)).toFixed(0)} por segundo de animação) → ${target}`);
} finally {
  b.close();
  await stack.stop();
}
