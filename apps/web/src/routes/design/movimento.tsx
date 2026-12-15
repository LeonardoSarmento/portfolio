import { createFileRoute } from "@tanstack/react-router";
import { NO_INDEX } from "@/lib/seo";

import { MotionPage } from "@/components/design/design-pages";

export const Route = createFileRoute("/design/movimento")({
  head: () => ({ meta: [{ title: "Design · movimento" }, NO_INDEX] }),
  component: MotionPage,
});
