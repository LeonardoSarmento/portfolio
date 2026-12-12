import { createFileRoute } from "@tanstack/react-router";

import { MotionPage } from "@/components/design/design-pages";

export const Route = createFileRoute("/design/movimento")({
  head: () => ({ meta: [{ title: "Design · movimento" }] }),
  component: MotionPage,
});
