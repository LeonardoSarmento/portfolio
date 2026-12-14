import { createFileRoute } from "@tanstack/react-router";

import { LOCALES } from "@/i18n/config";
import { joinLocale } from "@/i18n/url";
import { ENV } from "@/env.public";
import { SITE_URL } from "@/lib/site";

const PAGES = ["/", "/posts", "/projetos", "/arquivo", "/contato", "/curriculo"];

const projectFiles = import.meta.glob("../content/projects/*.md", { query: "?raw", import: "default", eager: true });
const projectSlugs = Object.keys(projectFiles).map((path) => path.split("/").pop()!.replace(/\.md$/, ""));

const escapeXml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

/** The published posts, newest first. The sitemap still works (without posts) when the API is down. */
async function publishedPosts(): Promise<Array<{ slug: string; updatedAt: string | null }>> {
  try {
    const response = await fetch(`${ENV.VITE_SERVER_URL}/trpc/post.list`);
    if (!response.ok) {
      return [];
    }
    const body = (await response.json()) as { result?: { data?: { items?: Array<{ slug: string; updatedAt?: string | null; publishedAt?: string | null }> } } };
    return (body.result?.data?.items ?? []).map((item) => ({ slug: item.slug, updatedAt: item.publishedAt ?? null }));
  } catch {
    return [];
  }
}

/** One `<url>` per page and language, each listing every language of the same page. */
function entry(path: string, lastmod?: string | null) {
  const alternates = [
    ...LOCALES.map((locale) => `<xhtml:link rel="alternate" hreflang="${locale}" href="${escapeXml(SITE_URL + joinLocale(path, locale))}"/>`),
    `<xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(SITE_URL + path)}"/>`,
  ].join("");
  return LOCALES.map((locale) => `<url><loc>${escapeXml(SITE_URL + joinLocale(path, locale))}</loc>${lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ""}${alternates}</url>`).join("");
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const posts = await publishedPosts();
        const urls = [
          ...PAGES.map((path) => entry(path)),
          ...projectSlugs.map((slug) => entry(`/projetos/${slug}`)),
          ...posts.map((post) => entry(`/posts/${post.slug}`, post.updatedAt)),
        ].join("");
        const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>`;
        return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});
