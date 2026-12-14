import { createFileRoute } from "@tanstack/react-router";
import { createFromSource } from "fumadocs-core/search/server";

import { source } from "@/lib/source";

// Multilingual mode indexes every locale in one database; no extra config.
const server = createFromSource(source, {
  // Tag = first URL segment (produto, arquitetura, ...), used by the filter chips.
  async buildIndex(page) {
    return {
      title: page.data.title,
      description: page.data.description,
      url: page.url,
      id: page.url,
      structuredData: await page.data.structuredData(),
      tag: page.slugs[0] ?? "geral",
    };
  },
});

export const Route = createFileRoute("/api/search")({
  server: {
    handlers: {
      GET: async ({ request }) => server.GET(request),
    },
  },
});
