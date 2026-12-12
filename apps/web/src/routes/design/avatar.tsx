import { createFileRoute } from "@tanstack/react-router";

import { BotStatesPage } from "@/components/design/design-pages";

export const Route = createFileRoute("/design/avatar")({
  head: () => ({ meta: [{ title: "Design · avatar" }] }),
  component: BotStatesPage,
});
