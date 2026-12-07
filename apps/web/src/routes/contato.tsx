import { createFileRoute } from "@tanstack/react-router";

import { ContactForm } from "@/components/contact-form";

export const Route = createFileRoute("/contato")({
  head: () => ({ meta: [{ title: "Nova mensagem" }] }),
  component: ContactForm,
});
