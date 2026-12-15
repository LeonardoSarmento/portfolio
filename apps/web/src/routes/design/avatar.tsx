import { createFileRoute } from "@tanstack/react-router";
import { NO_INDEX } from "@/lib/seo";

import { BotStatesPage } from "@/components/design/design-pages";

export const Route = createFileRoute("/design/avatar")({
  head: () => ({ meta: [{ title: "Design · avatar" }, NO_INDEX] }),
  component: BotStatesPage,
});
