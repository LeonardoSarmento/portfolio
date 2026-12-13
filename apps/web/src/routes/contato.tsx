import { createFileRoute } from "@tanstack/react-router";

import { createTranslate } from "@/i18n/translate";
import { ContactPage } from "@/components/contact/contact-page";

// Contato is its own screen (not a window over the inbox). The "Nova mensagem" sheet that writes the
// message lives in the root and opens from any screen, this one included (docs: Telas → Contato).
export const Route = createFileRoute("/contato")({
  head: ({ match }) => ({ meta: [{ title: createTranslate(match.context.i18n.locale)("pages.contact") }] }),
  component: ContactPage,
});
