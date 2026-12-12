import { createFileRoute } from "@tanstack/react-router";

import { WorstCasePage } from "@/components/design/design-pages";

export const Route = createFileRoute("/design/pior-caso")({
  head: () => ({ meta: [{ title: "Design · pior-caso" }] }),
  component: WorstCasePage,
});
