import { createFileRoute } from "@tanstack/react-router";

import { AboutView } from "@/components/about-view";

export const Route = createFileRoute("/sobre")({
  head: () => ({ meta: [{ title: "Sobre" }] }),
  component: AboutView,
});
