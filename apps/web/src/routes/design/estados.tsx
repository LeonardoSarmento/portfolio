import { createFileRoute } from "@tanstack/react-router";

import { StatesPage } from "@/components/design/design-pages";

export const Route = createFileRoute("/design/estados")({
  head: () => ({ meta: [{ title: "Design · estados" }] }),
  component: StatesPage,
});
