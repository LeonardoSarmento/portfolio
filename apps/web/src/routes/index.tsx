import { createFileRoute } from "@tanstack/react-router";

import { Inbox } from "@/components/inbox";
import { listPostsOptions } from "@/lib/posts";

export const Route = createFileRoute("/")({
  validateSearch: (s: Record<string, unknown>): { label?: string } => ({
    label: typeof s.label === "string" ? s.label : undefined,
  }),
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(listPostsOptions(context.trpc)),
  component: Home,
});

function Home() {
  const { label } = Route.useSearch();
  return (
    <Inbox label={label}>
      <p className="px-12 py-8 text-[#737373]">Selecione um e-mail para ler.</p>
    </Inbox>
  );
}
