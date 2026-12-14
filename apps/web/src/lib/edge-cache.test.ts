import { describe, expect, it } from "vite-plus/test";

import { forBrowser, isCacheableRequest, isCacheableResponse, withEdgeTtl } from "./edge-cache";

const get = (path: string, headers: Record<string, string> = {}, method = "GET") => new Request(`https://leosarmento.com${path}`, { method, headers });

describe("isCacheableRequest", () => {
  it("shares public pages, in any language", () => {
    for (const path of ["/", "/en/posts/hello", "/projetos/homefig", "/sitemap.xml"]) {
      expect(isCacheableRequest(get(path)), path).toBe(true);
    }
  });
  it("never shares the author's screens, server functions, writes or a visitor with a session", () => {
    expect(isCacheableRequest(get("/?zz=1"))).toBe(false);
    expect(isCacheableRequest(get("/dashboard"))).toBe(false);
    expect(isCacheableRequest(get("/en/login"))).toBe(false);
    expect(isCacheableRequest(get("/_serverFn/abc"))).toBe(false);
    expect(isCacheableRequest(get("/", {}, "POST"))).toBe(false);
    expect(isCacheableRequest(get("/", { cookie: "better-auth.session_token=x" }))).toBe(false);
    expect(isCacheableRequest(get("/", { cookie: "theme=dark" }))).toBe(true);
  });
});

describe("isCacheableResponse", () => {
  const html = (init: ResponseInit = {}) => new Response("<p>x</p>", { ...init, headers: { "content-type": "text/html", ...init.headers } });
  it("keeps finished public pages only", () => {
    expect(isCacheableResponse(html())).toBe(true);
    expect(isCacheableResponse(html({ status: 404 }))).toBe(false);
    expect(isCacheableResponse(html({ headers: { "set-cookie": "a=b" } }))).toBe(false);
    expect(isCacheableResponse(html({ headers: { "cache-control": "no-store" } }))).toBe(false);
    expect(isCacheableResponse(new Response("{}", { headers: { "content-type": "application/json" } }))).toBe(false);
  });
});

describe("withEdgeTtl", () => {
  it("sets the edge lifetime and keeps the body", async () => {
    const out = withEdgeTtl(new Response("hi", { headers: { "content-type": "text/html" } }));
    expect(out.headers.get("cache-control")).toBe("public, max-age=0, s-maxage=120");
    expect(await out.text()).toBe("hi");
  });
});

describe("forBrowser", () => {
  it("makes the browser ask again, whatever the copy says", () => {
    const out = forBrowser(new Response("x", { headers: { "cache-control": "public, max-age=14400, s-maxage=120" } }));
    expect(out.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
  });
});
