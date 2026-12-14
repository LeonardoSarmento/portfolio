// Serves the production build of the web (apps/web/dist) the way the edge does: static files from dist/client with
// compression and the same cache headers, everything else through the Worker's fetch handler. For Lighthouse runs.
//   PORT=4400 node scripts/servir-build.mjs
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { pathToFileURL } from "node:url";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";

const ROOT = join(process.cwd(), "apps/web/dist");
const PORT = Number(process.env.PORT ?? 4400);
const TYPES = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain",
};
const COMPRESSIBLE = new Set([".js", ".css", ".svg", ".json", ".webmanifest", ".txt", ".html"]);
const cache = new Map();

const { default: worker } = await import(pathToFileURL(join(ROOT, "server/server.js")).href);

function compress(buf, accept) {
  if (/\bbr\b/.test(accept)) {
    return ["br", brotliCompressSync(buf, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } })];
  }
  if (/\bgzip\b/.test(accept)) {
    return ["gzip", gzipSync(buf)];
  }
  return [null, buf];
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const accept = String(req.headers["accept-encoding"] ?? "");
  const file = normalize(join(ROOT, "client", decodeURIComponent(url.pathname)));
  if (url.pathname !== "/" && file.startsWith(join(ROOT, "client")) && existsSync(file) && statSync(file).isFile()) {
    const ext = extname(file);
    const headers = { "content-type": TYPES[ext] ?? "application/octet-stream" };
    if (url.pathname.startsWith("/assets/")) {
      headers["cache-control"] = "public, max-age=31536000, immutable";
    }
    if (COMPRESSIBLE.has(ext)) {
      const key = `${file}|${/\bbr\b/.test(accept) ? "br" : "gz"}`;
      if (!cache.has(key)) {
        cache.set(key, compress(readFileSync(file), accept));
      }
      const [enc, body] = cache.get(key);
      if (enc) {
        headers["content-encoding"] = enc;
      }
      headers["content-length"] = body.length;
      res.writeHead(200, headers);
      res.end(body);
    } else {
      headers["content-length"] = statSync(file).size;
      res.writeHead(200, headers);
      createReadStream(file).pipe(res);
    }
    return;
  }
  // Everything else: the Worker.
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    headers.set(k, Array.isArray(v) ? v.join(", ") : String(v));
  }
  const response = await worker.fetch(new Request(url, { method: req.method, headers }), {}, { waitUntil() {}, passThroughOnException() {} });
  const out = {};
  response.headers.forEach((v, k) => {
    out[k] = v;
  });
  const raw = Buffer.from(await response.arrayBuffer());
  const type = String(out["content-type"] ?? "");
  if (/text|json|xml|javascript/.test(type) && !out["content-encoding"]) {
    const [enc, body] = compress(raw, accept);
    if (enc) {
      out["content-encoding"] = enc;
    }
    out["content-length"] = body.length;
    res.writeHead(response.status, out);
    res.end(body);
    return;
  }
  res.writeHead(response.status, out);
  res.end(raw);
}).listen(PORT, () => console.log(`SERVINDO http://localhost:${PORT}`));
