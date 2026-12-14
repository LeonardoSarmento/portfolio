#!/usr/bin/env node
// Production checklist of TanStack Start (docs: Padrões → TanStack → Checklist de produção), as HTTP checks
// against a deployed site. Repeat it after every deploy; items that need a person or a browser are listed at the end.
//
//   node scripts/check-producao.mjs                       (https://leosarmento.com, API https://api.leosarmento.com)
//   SITE=https://x API=https://y node scripts/check-producao.mjs
//   CHECK_EMAIL=... CHECK_PASSWORD=... node scripts/check-producao.mjs   (also checks sign-in, cookie flags and sign-out)
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

import { check } from "./lib/browser.mjs";

const SITE = (process.env.SITE ?? "https://leosarmento.com").replace(/\/$/, "");
const API = (process.env.API ?? "https://api.leosarmento.com").replace(/\/$/, "");
// The sign-in page is private (never cached, not in the sitemap) but crawlable: robots.txt blocks only the author area.
const ROBOTS_BLOCKED = ["/dashboard", "/escrever", "/mensagens", "/rascunhos", "/analytics", "/configuracoes"];
const PRIVATE = ["/login", ...ROBOTS_BLOCKED];
const get = (url, init = {}) => fetch(url, { redirect: "manual", ...init });
const text = async (url, init) => (await get(url, init)).text();
const section = (title) => console.log(`\n${title}`);

const result = { commit: process.env.COMMIT ?? "", site: SITE, api: API, at: new Date().toISOString() };

section("1. Variáveis de ambiente em produção");
const settings = await get(`${API}/trpc/settings.get`, { headers: { origin: SITE } });
check("a API responde com a configuração do site (200)", settings.status === 200);
check("CORS_ORIGIN é o site (access-control-allow-origin)", settings.headers.get("access-control-allow-origin") === SITE);

section("2. Segredos fora do navegador");
const home = await text(`${SITE}/`);
const scripts = [...new Set([...home.matchAll(/\/assets\/[^"']+\.js/g)].map((m) => m[0]))];
const bundles = await Promise.all(scripts.map((path) => text(`${SITE}${path}`)));
const secrets = ["BETTER_AUTH_SECRET", "INSTAGRAM_ACCESS_TOKEN", "GITHUB_TOKEN"].flatMap((name) => {
  const env = "apps/server/.env";
  const line = existsSync(env) ? readFileSync(env, "utf8").split(/\r?\n/).find((l) => l.startsWith(`${name}=`)) : undefined;
  return line && line.length > name.length + 8 ? [line.slice(name.length + 1)] : [];
});
check(`nenhum segredo real aparece em ${bundles.length} arquivos JS do cliente (${secrets.length} valores procurados)`, bundles.every((js) => secrets.every((s) => !js.includes(s))));
// O nome BETTER_AUTH_SECRET aparece na lista de variáveis da própria biblioteca do Better Auth: é só um nome, não o valor.
const maps = await Promise.all(scripts.slice(0, 5).map((path) => get(`${SITE}${path}.map`)));
check("source maps não são publicados (nenhum responde 200)", maps.every((r) => r.status !== 200));

section("3. Endpoints chamados direto, sem sessão");
const unauth = await get(`${API}/trpc/analytics.overview`);
check("leitura privada recusada (401)", unauth.status === 401);
const unauthWrite = await get(`${API}/trpc/post.create`, { method: "POST", headers: { "content-type": "application/json", origin: SITE }, body: "{}" });
check("escrita privada recusada sem sessão (401/403/404, nunca 2xx)", [401, 403, 404, 405].includes(unauthWrite.status));

section("4. Sessão, saída e cookies");
if (process.env.CHECK_EMAIL && process.env.CHECK_PASSWORD) {
  const signIn = await get(`${API}/api/auth/sign-in/email`, { method: "POST", headers: { "content-type": "application/json", origin: SITE }, body: JSON.stringify({ email: process.env.CHECK_EMAIL, password: process.env.CHECK_PASSWORD }) });
  const cookies = signIn.headers.getSetCookie();
  check("login do autor funciona (200)", signIn.status === 200);
  check("cookie de sessão: Secure, HttpOnly e SameSite", cookies.length > 0 && cookies.every((c) => /;\s*secure/i.test(c) && /;\s*httponly/i.test(c) && /;\s*samesite=/i.test(c)));
  const jar = cookies.map((c) => c.split(";")[0]).join("; ");
  const me = await get(`${API}/trpc/analytics.overview`, { headers: { cookie: jar, origin: SITE } });
  check("com a sessão, a leitura privada passa (não é 401)", me.status !== 401);
  await get(`${API}/api/auth/sign-out`, { method: "POST", headers: { cookie: jar, origin: SITE, "content-type": "application/json" }, body: "{}" });
  const after = await get(`${API}/trpc/analytics.overview`, { headers: { cookie: jar, origin: SITE } });
  check("depois de sair, a mesma sessão volta a ser recusada (401)", after.status === 401);
} else {
  console.log("PULOU  defina CHECK_EMAIL e CHECK_PASSWORD para testar login, cookies e saída");
}

section("5. Escritas inválidas e de outra origem");
const body = JSON.stringify({ email: "a@b.co", password: "x12345678" });
const evil = await get(`${API}/api/auth/sign-in/email`, { method: "POST", headers: { "content-type": "application/json", origin: "https://evil.example" }, body });
check("escrita vinda de outra origem recusada (403 INVALID_ORIGIN)", evil.status === 403);
const malformed = await get(`${API}/api/auth/sign-in/email`, { method: "POST", headers: { "content-type": "application/json", origin: SITE }, body: "{não é json" });
check("corpo malformado recusado (4xx)", malformed.status >= 400 && malformed.status < 500);
const signup = await get(`${API}/api/auth/sign-up/email`, { method: "POST", headers: { "content-type": "application/json", origin: SITE }, body: JSON.stringify({ email: "x@example.com", password: "x12345678901", name: "x" }) });
check("cadastro fechado (400)", signup.status === 400);

section("6. Isolamento de dados privados");
const dashboard = await text(`${SITE}/dashboard`);
check("HTML de /dashboard sem sessão não traz dados do autor (nem e-mail)", !/@gmail\.com|@example\.com/.test(dashboard));
check("HTML público não define cookie", (await get(`${SITE}/`)).headers.getSetCookie().length === 0);

section("7. Cabeçalhos de cache");
for (const path of PRIVATE) {
  const r = await get(`${SITE}${path}`);
  check(`${path}: Cache-Control no-store`, (r.headers.get("cache-control") ?? "").includes("no-store"));
}
check("/en/dashboard (com idioma): Cache-Control no-store", ((await get(`${SITE}/en/dashboard`)).headers.get("cache-control") ?? "").includes("no-store"));

for (const path of ["/", "/en/posts", "/projetos"]) {
  await get(`${SITE}${path}`);
  const cc = (await get(`${SITE}${path}`)).headers.get("cache-control") ?? "";
  check(`${path}: o navegador revalida (sem max-age maior que 0), mesmo em cópia da borda`, !/max-age=[1-9]/.test(cc));
}
check("/?x=1 (com query) não entra na cópia da borda", !/s-maxage/.test((await get(`${SITE}/?x=${Date.now()}`)).headers.get("cache-control") ?? ""));

section("9. Status: sucesso, ausente, redirecionamento");
const status = async (path) => (await get(`${SITE}${path}`)).status;
check("página inexistente: 404", (await status("/nao-existe-xyz")) === 404);
check("post inexistente: 404", (await status("/posts/nao-existe-xyz")) === 404);
check("projeto inexistente: 404", (await status("/projetos/nao-existe-xyz")) === 404);
const www = await get("https://www.leosarmento.com/");
check("www redireciona para o site (301)", www.status === 301 && www.headers.get("location") === `${SITE}/`);
for (const path of ["/", "/en", "/zh", "/posts", "/projetos", "/arquivo", "/contato", "/curriculo"]) {
  check(`${path}: 200`, (await status(path)) === 200);
}

section("10. HTML público antes do JavaScript");
const tag = (html, re) => re.exec(html)?.[1] ?? "";
for (const [path, canonical] of [["/", `${SITE}/`], ["/en", `${SITE}/en`], ["/contato", `${SITE}/contato`]]) {
  const html = await text(`${SITE}${path}`);
  check(`${path}: título, descrição, canonical e og:image`, tag(html, /<title>([^<]+)<\/title>/).length > 5 && tag(html, /<meta name="description" content="([^"]{30,})"/) !== "" && tag(html, /<link rel="canonical" href="([^"]+)"/) === canonical && html.includes('property="og:image"'));
  check(`${path}: hreflang nas 3 línguas e x-default`, ["pt-BR", "en-US", "zh-CN", "x-default"].every((l) => html.includes(`hrefLang="${l}"`) || html.includes(`hreflang="${l}"`)));
}
const posts = (await (await get(`${API}/trpc/post.list`)).json()).result.data.items;
const firstPost = posts[0]?.slug;
const postHtml = await text(`${SITE}/posts/${firstPost}`);
check(`/posts/${firstPost}: BlogPosting, og:type article, título próprio`, postHtml.includes('"@type":"BlogPosting"') && postHtml.includes('content="article"') && !tag(postHtml, /<title>([^<]+)<\/title>/).startsWith("Leonardo Sarmento · Portfólio"));
check("home: Person e WebSite em JSON-LD", home.includes('"@type":"Person"') && home.includes('"@type":"WebSite"'));
check("/login e /dashboard: noindex", (await text(`${SITE}/login`)).includes('content="noindex, nofollow"') && dashboard.includes('content="noindex, nofollow"'));
check("og.png existe (image/png)", (await get(`${SITE}/og.png`)).headers.get("content-type") === "image/png");

section("11. robots.txt, sitemap e llms.txt");
const robots = await text(`${SITE}/robots.txt`);
check("robots.txt libera o site e bloqueia as áreas privadas", ROBOTS_BLOCKED.every((p) => robots.includes(`Disallow: ${p}`)) && robots.includes("Allow: /"));
check("robots.txt aponta para o sitemap", robots.includes(`Sitemap: ${SITE}/sitemap.xml`));
const sitemap = await text(`${SITE}/sitemap.xml`);
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
check(`sitemap lista páginas (${locs.length} endereços, múltiplo de 3 línguas)`, locs.length > 0 && locs.length % 3 === 0 && locs.every((l) => l.startsWith(SITE)));
const codes = [];
for (let i = 0; i < locs.length; i += 10) {
  codes.push(...(await Promise.all(locs.slice(i, i + 10).map(async (l) => (await get(l)).status))));
}
const broken = locs.flatMap((l, i) => (codes[i] === 200 ? [] : [`${codes[i]} ${l}`]));
check(`todo endereço do sitemap responde 200${broken.length ? ": " + broken.join(", ") : ""}`, broken.length === 0);
check("o sitemap não lista áreas privadas", locs.every((l) => !PRIVATE.some((p) => new URL(l).pathname.replace(/^\/(en|zh)/, "").startsWith(p))));
const llms = await get(`${SITE}/llms.txt`);
check("llms.txt (200, text/plain)", llms.status === 200 && (llms.headers.get("content-type") ?? "").startsWith("text/plain"));

section("12. Peso das páginas (linha de base)");
// Bytes on the wire (gzip), as curl counts them: fetch would hand back the decompressed body.
const gz = (url) => Number(execFileSync("curl", ["-s", "-o", process.platform === "win32" ? "NUL" : "/dev/null", "-H", "accept-encoding: gzip", "-w", "%{size_download}", url]));
const sizes = scripts.map((p) => gz(`${SITE}${p}`));
console.log(`INFO  HTML ${(home.length / 1024).toFixed(0)} kB; ${scripts.length} JS, ${(sizes.reduce((a, b) => a + b, 0) / 1024).toFixed(0)} kB transferidos na home`);
check("a home carrega menos de 600 kB de JS (gzip)", sizes.reduce((a, b) => a + b, 0) < 600 * 1024);

section("14. Ponto de entrada em produção");
const asset = scripts[0];
const assetHead = await get(`${SITE}${asset}`);
check("arquivo estático responde 200 com cache longo", assetHead.status === 200 && /max-age=\d{6,}/.test(assetHead.headers.get("cache-control") ?? ""));
check("rota de servidor (sitemap.xml) responde 200 application/xml", (await get(`${SITE}/sitemap.xml`)).headers.get("content-type")?.startsWith("application/xml") === true);
check("link direto para página interna (/en/posts/…): 200", (await status(`/en/posts/${firstPost}`)) === 200);
check("a API responde pelo domínio próprio", (await get(`${API}/trpc/post.list`)).status === 200);

console.log(`\nSite ${result.site} · API ${result.api} · ${result.at}`);
console.log("Fora deste script (pessoa ou navegador): 8 navegação direta × cliente, 12 percurso em rede lenta, 13 erro controlado nos logs, 14 ensaio de rollback.");
