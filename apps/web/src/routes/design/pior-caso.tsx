import { createFileRoute } from "@tanstack/react-router";
import { NO_INDEX } from "@/lib/seo";

import { WorstCasePage } from "@/components/design/design-pages";

export const Route = createFileRoute("/design/pior-caso")({
  head: () => ({ meta: [{ title: "Design · pior-caso" }, NO_INDEX] }),
  component: WorstCasePage,
});
