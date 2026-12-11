import { createFileRoute } from "@tanstack/react-router";

import { ContactForm } from "@/components/contact-form";
import { EmptyReading } from "@/components/empty-reading";
import { Inbox } from "@/components/inbox";
import { parseVista } from "@/lib/library";
import type { Vista } from "@/lib/library";
import { listPostsOptions } from "@/lib/posts";

export const Route = createFileRoute("/contato")({
  head: () => ({ meta: [{ title: "Nova mensagem" }] }),
  validateSearch: (s: Record<string, unknown>): { label?: string; vista?: Vista } => ({
    label: typeof s.label === "string" ? s.label : undefined,
    vista: parseVista(s.vista),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(listPostsOptions(context.trpc)),
  component: Contact,
});

// The compose window docks over the inbox, which stays behind it, dimmed (design 05).
function Contact() {
  return (
    <>
      <Inbox shortcuts={false}>
        <EmptyReading kind="post" />
      </Inbox>
      <ContactForm />
    </>
  );
}
