import { createFileRoute, Outlet } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useFumadocsLoader } from "fumadocs-core/source/client";

import { DocsLayout } from "fumadocs-ui/layouts/spacious";
import { baseOptions } from "@/lib/layout.shared";
import { source } from "@/lib/source";

export const Route = createFileRoute("/{-$lang}/docs")({
  component: Layout,
  loader: ({ params }) => serverLoader({ data: params.lang }),
  // The page tree is the same for every page of a locale: load it once.
  staleTime: Infinity,
});

const serverLoader = createServerFn({ method: "GET" })
  .validator((lang?: string) => lang)
  .handler(async ({ data: lang }) => ({
    pageTree: await source.serializePageTree(source.getPageTree(lang)),
  }));

function Layout() {
  const { lang } = Route.useParams();
  const { pageTree } = useFumadocsLoader(Route.useLoaderData());

  return (
    <DocsLayout {...baseOptions(lang)} tree={pageTree}>
      <Outlet />
    </DocsLayout>
  );
}
