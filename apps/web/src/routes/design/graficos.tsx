import { createFileRoute } from "@tanstack/react-router";

import { ChartsPage } from "@/components/design/charts-page";

export const Route = createFileRoute("/design/graficos")({
  // The charts measure the browser (text, width): drawn there only, like the author's screens.
  ssr: false,
  head: () => ({ meta: [{ title: "Design · gráficos" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: ChartsPage,
});
