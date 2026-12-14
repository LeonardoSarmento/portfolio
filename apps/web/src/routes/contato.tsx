import { createFileRoute } from "@tanstack/react-router";

import { pageHead } from "@/lib/page-head";
import { ContactPage } from "@/components/contact/contact-page";

// Contato is its own screen (not a window over the inbox). The "Nova mensagem" sheet that writes the
// message lives in the root and opens from any screen, this one included (docs: Telas → Contato).
export const Route = createFileRoute("/contato")({
  // The photo of the page is in the first paint (the page is drawn with it, not with the avatar first and the photo after).
  loader: ({ context }) => context.queryClient.ensureQueryData(context.trpc.about.photos.queryOptions()).catch(() => null),
  head: pageHead("pages.contact", "pages.contactDescription"),
  component: ContactPage,
});
