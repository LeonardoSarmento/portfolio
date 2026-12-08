import { createFileRoute } from "@tanstack/react-router";

import { WorstCasePage } from "@/components/design-pages";

export const Route = createFileRoute("/design/pior-caso")({
  head: () => ({ meta: [{ title: "Design · pior-caso" }] }),
  component: WorstCasePage,
});
