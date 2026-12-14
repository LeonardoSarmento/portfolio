import { createFileRoute } from "@tanstack/react-router";

import { ChartsPage } from "@/components/design/charts-page";

export const Route = createFileRoute("/design/graficos")({
  // Drawn on the server too (each chart has an initial width), so the page paints with its content and the browser adopts the real width.
  head: () => ({ meta: [{ title: "Design · gráficos" }] }),
  component: ChartsPage,
});
