import { createFileRoute } from "@tanstack/react-router";

import { ENV } from "@/env.public";
import { parseFrontmatter, parseList } from "@/lib/frontmatter";
import { KNOWS_ABOUT, SAME_AS } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

const projectFiles = import.meta.glob("../content/projects/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

const clean = (value: string) => value.replaceAll(/[[\]]/g, "").replaceAll(/\s+/g, " ").trim();

/** The case studies, newest first: the most citable content of the site. */
function projectLines(): Array<string> {
  return Object.entries(projectFiles)
    .map(([path, raw]) => {
      const { meta } = parseFrontmatter(raw);
      const stack = parseList(meta.stack);
      return {
        date: meta.date ?? "",
        line: `- [${clean(meta.title ?? "")}](${SITE_URL}/projetos/${path.split("/").pop()!.replace(/\.md$/, "")}): ${clean(meta.summary ?? "")}${stack.length > 0 ? ` (${stack.join(", ")})` : ""}`,
      };
    })
    .filter((project) => project.line.includes("]("))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((project) => project.line);
}

async function postLines(): Promise<Array<string>> {
  try {
    const response = await fetch(`${ENV.VITE_SERVER_URL}/trpc/post.list`);
    if (!response.ok) {
      return [];
    }
    const body = (await response.json()) as { result?: { data?: { items?: Array<{ slug: string; subject: string }> } } };
    return (body.result?.data?.items ?? []).map((post) => `- [${clean(post.subject)}](${SITE_URL}/posts/${post.slug})`);
  } catch {
    return [];
  }
}

/** What an AI assistant should know about the site: who the author is, what he offers, where the content is. Portuguese first, then English. */
export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: async () => {
        const posts = await postLines();
        const projects = projectLines();
        const text = [
          "# Leonardo Sarmento",
          "",
          "> Engenheiro de software freelancer (web e mobile) em Vitória, ES, Brasil. Desenvolve aplicações sob medida com React, React Native, TypeScript e Node.js, integrações de API e arquitetura frontend. Atende remotamente, em português e inglês. / Freelance software engineer (web and mobile) based in Vitória, Brazil. Builds custom applications with React, React Native, TypeScript and Node.js, API integrations and frontend architecture. Works remotely, in Portuguese and English.",
          "",
          "## Serviços / Services",
          "",
          "- Aplicações web e mobile sob medida / Custom web and mobile applications (React, React Native, Expo).",
          "- Arquitetura frontend, componentes reutilizáveis e design systems / Frontend architecture, reusable components and design systems.",
          "- Integração com APIs REST e backends Node.js / REST API integration and Node.js backends.",
          "- Apps offline-first e integração com dispositivos Bluetooth (BLE) / Offline-first apps and Bluetooth (BLE) device integration.",
          "- Sistemas de gestão e fluxos de processo (BPMN) / Business management systems and process workflows (BPMN).",
          "",
          "## Contratar / Hire",
          "",
          `- [Contato / Contact](${SITE_URL}/contato): formulário; a resposta chega por e-mail / form; replies arrive by e-mail.`,
          `- [Contact (English)](${SITE_URL}/en/contato)`,
          "",
          "## Páginas / Pages",
          "",
          `- [Sobre / About](${SITE_URL}/): trajetória, experiência e formação / background, experience and education`,
          `- [Projetos / Projects](${SITE_URL}/projetos): estudos de caso / case studies`,
          `- [Posts](${SITE_URL}/posts): notas e artigos / notes and articles`,
          `- [Arquivo / Archive](${SITE_URL}/arquivo): todos os posts por data / every post by date`,
          `- [Currículo / Résumé](${SITE_URL}/curriculo): experiência completa / full experience`,
          `- English: ${SITE_URL}/en, 中文: ${SITE_URL}/zh`,
          "",
          ...(projects.length > 0 ? ["## Projetos / Projects (estudos de caso escritos em português / case studies written in Portuguese)", "", ...projects, ""] : []),
          ...(posts.length > 0 ? ["## Posts recentes / Recent posts", "", ...posts, ""] : []),
          "## Fatos / Facts",
          "",
          "- Autor / Author: Leonardo Araujo Sarmento.",
          `- Tecnologias / Technologies: ${KNOWS_ABOUT.join(", ")}.`,
          "- Idiomas / Languages: português e English; o site também existe em 中文 / Portuguese and English; the site also exists in Chinese.",
          "- Site: TanStack Start, Hono, tRPC, Cloudflare (Workers, D1, R2).",
          `- Mapa do site / Sitemap: ${SITE_URL}/sitemap.xml`,
          "",
          "## Perfis / Profiles",
          "",
          ...SAME_AS.map((url) => `- ${url}`),
          "",
        ].join("\n");
        return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});
