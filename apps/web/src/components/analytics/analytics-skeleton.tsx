import { Skeleton } from "@portfolio/ui/components/skeleton";

import { AmbientBackground } from "@/components/layout/ambient";
import { PageHeader } from "@/components/layout/page-header";
import { useT } from "@/i18n/react";

const card = "border-line bg-card rounded-2xl border";

function KpiSkeleton() {
  return (
    <div className={`${card} flex flex-col gap-3 p-5`}>
      <div className="flex items-center gap-2.5">
        <Skeleton className="size-8 rounded-lg" />
        <Skeleton className="h-3.5 w-28" />
      </div>
      <Skeleton className="h-9 w-24" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-2/3" />
    </div>
  );
}

function SectionSkeleton({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-3.5 w-80 max-w-full" />
      </div>
      {children}
    </div>
  );
}

/** What the screen is made of, drawn while the numbers arrive: the page does not jump when they do. */
export function AnalyticsSkeleton() {
  const t = useT();
  return (
    <div className="font-ui relative isolate min-h-full text-sm" role="status" aria-live="polite" aria-label={t("analytics.loading")}>
      <AmbientBackground />
      <PageHeader trail={[{ label: t("dashboard.title"), to: "/dashboard" }, { label: t("analytics.title") }]} />
      <div className="flex max-w-[1360px] flex-col gap-10 px-5 py-8 md:px-12">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="font-display m-0 mb-2 text-[32px] leading-tight font-extrabold">{t("analytics.title")}</h1>
            <p className="text-dim m-0">{t("analytics.loadingNumbers")}</p>
          </div>
          <Skeleton className="h-10 w-52 rounded-xl" />
        </div>
        <SectionSkeleton>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <KpiSkeleton key={i} />)}</div>
        </SectionSkeleton>
        <SectionSkeleton>
          <div className={`${card} p-5`}>
            <Skeleton className="mb-4 h-3 w-48" />
            <div className="flex h-40 items-end gap-[3px]">
              {Array.from({ length: 30 }, (_, i) => (
                <Skeleton key={i} className="flex-1 rounded-t-sm rounded-b-none" style={{ height: `${20 + ((i * 37) % 70)}%` }} />
              ))}
            </div>
          </div>
        </SectionSkeleton>
        <SectionSkeleton>
          <div className="grid gap-5 xl:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className={`${card} flex flex-col gap-3 p-5`}>
                <Skeleton className="h-4 w-24" />
                {[0, 1, 2].map((r) => <Skeleton key={r} className="h-5 w-full" />)}
              </div>
            ))}
          </div>
        </SectionSkeleton>
      </div>
    </div>
  );
}
