import { createFileRoute } from "@tanstack/react-router";

import { ContactForm } from "@/components/contact-form";
import { Inbox } from "@/components/inbox";
import { listPostsOptions } from "@/lib/posts";

export const Route = createFileRoute("/contato")({
  head: () => ({ meta: [{ title: "Nova mensagem" }] }),
  validateSearch: (s: Record<string, unknown>): { label?: string } => ({
    label: typeof s.label === "string" ? s.label : undefined,
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(listPostsOptions(context.trpc)),
  component: Contact,
});

// The compose window docks over the inbox, which stays behind it, dimmed (design 05).
function Contact() {
  return (
    <>
      <Inbox shortcuts={false}>
        <p className="px-12 py-8 text-[#737373]">Selecione um e-mail para ler.</p>
      </Inbox>
      <ContactForm />
    </>
  );
}
