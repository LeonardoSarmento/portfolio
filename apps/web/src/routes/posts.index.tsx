import { createFileRoute } from "@tanstack/react-router";

import { Inbox } from "@/components/inbox";
import { parseVista } from "@/lib/library";
import type { Vista } from "@/lib/library";
import { listPostsOptions } from "@/lib/posts";

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): { label?: string; vista?: Vista } => ({
    label: typeof s.label === "string" ? s.label : undefined,
    vista: parseVista(s.vista),
  }),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(listPostsOptions(context.trpc)),
  component: Home,
});

function Home() {
  const { label, vista } = Route.useSearch();
  return (
    <Inbox label={label} vista={vista}>
      <p className="px-12 py-8 text-faint">Selecione um e-mail para ler.</p>
    </Inbox>
  );
}
