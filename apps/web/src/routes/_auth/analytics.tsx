import { createFileRoute } from "@tanstack/react-router";

import { AnalyticsSkeleton } from "@/components/analytics/analytics-skeleton";
import { AnalyticsView } from "@/components/analytics/analytics-view";
import { titleHead } from "@/lib/page-head";
import { parseDays } from "@/lib/analytics-admin";

export const Route = createFileRoute("/_auth/analytics")({
  validateSearch: (s: Record<string, unknown>): { dias?: 7 | 90 } => {
    const days = parseDays(s.dias);
    return { dias: days === 30 ? undefined : days };
  },
  loaderDeps: ({ search }) => ({ days: parseDays(search.dias) }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(context.trpc.analytics.overview.queryOptions({ days: deps.days })),
  pendingMs: 150,
  pendingComponent: AnalyticsSkeleton,
  head: titleHead("analytics.title"),
  component: AnalyticsView,
});
