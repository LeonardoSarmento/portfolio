import { createFileRoute } from "@tanstack/react-router";
import { NO_INDEX } from "@/lib/seo";

import { StatesPage } from "@/components/design/design-pages";

export const Route = createFileRoute("/design/estados")({
  head: () => ({ meta: [{ title: "Design · estados" }, NO_INDEX] }),
  component: StatesPage,
});
