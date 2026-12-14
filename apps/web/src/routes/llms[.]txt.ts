import { createFileRoute } from "@tanstack/react-router";

import { ENV } from "@/env.public";
import { SITE_URL } from "@/lib/site";

/** What an AI assistant should know about the site: who the author is, where the content is, and the facts worth citing. */
async function postLines(): Promise<Array<string>> {
  try {
    const response = await fetch(`${ENV.VITE_SERVER_URL}/trpc/post.list`);
    if (!response.ok) {
      return [];
    }
    const body = (await response.json()) as { result?: { data?: { items?: Array<{ slug: string; subject: string }> } } };
    return (body.result?.data?.items ?? []).map((post) => `- [${post.subject.replaceAll(/[[\]]/g, "")}](${SITE_URL}/posts/${post.slug})`);
  } catch {
    return [];
  }
}

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: async () => {
        const posts = await postLines();
        const text = [
          "# Leonardo Sarmento",
          "",
          "> Portfólio de Leonardo Sarmento, desenvolvedor de software em Vitória, ES (Brasil): projetos, estudos de caso e notas. O site é uma caixa de entrada: cada post é um e-mail. Disponível em português (padrão), inglês (/en) e chinês (/zh).",
          "",
          "## Páginas",
          "",
          `- [Sobre](${SITE_URL}/): trajetória, experiência e formação`,
          `- [Projetos](${SITE_URL}/projetos): estudos de caso e projetos`,
          `- [Posts](${SITE_URL}/posts): notas e artigos`,
          `- [Arquivo](${SITE_URL}/arquivo): todos os posts por data`,
          `- [Currículo](${SITE_URL}/curriculo): currículo completo`,
          `- [Contato](${SITE_URL}/contato): como falar com o autor`,
          "",
          ...(posts.length > 0 ? ["## Posts recentes", "", ...posts, ""] : []),
          "## Fatos",
          "",
          "- Autor: Leonardo Araujo Sarmento, desenvolvedor de software.",
          "- Construído com TanStack Start, Hono, tRPC e Cloudflare (Workers, D1, R2).",
          `- Mapa do site: ${SITE_URL}/sitemap.xml`,
          "",
          "## Contato",
          "",
          "- GitHub: https://github.com/LeonardoSarmento",
          "- LinkedIn: https://www.linkedin.com/in/leonardo-araujo-sarmento",
          "",
        ].join("\n");
        return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});
