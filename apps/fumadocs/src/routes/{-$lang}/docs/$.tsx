import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { MarkdownCopyButton, ViewOptionsPopover } from "fumadocs-ui/layouts/spacious/page";
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from "fumadocs-ui/layouts/spacious/page";
import { Suspense, use } from "react";

import { useMDXComponents } from "@/components/mdx";
import { SiteFooter } from "@/components/site-footer";
import { getPageImageUrl, gitConfig } from "@/lib/shared";
import { docs, source } from "@/lib/source";

export const Route = createFileRoute("/{-$lang}/docs/$")({
  component: Page,
  loader: async ({ params }) => {
    const data = await serverLoader({
      data: { slugs: params._splat?.split("/") ?? [], lang: params.lang },
    });
    await docs.getPage(data.path)?.preload();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: loaderData ? [{ property: "og:image", content: loaderData.imageUrl }] : [],
  }),
});

const serverLoader = createServerFn({ method: "GET" })
  .validator((data: { slugs: Array<string>; lang?: string }) => data)
  .handler(async ({ data: { slugs, lang } }) => {
    const page = source.getPage(slugs, lang);
    if (!page) {
      throw notFound();
    }

    return {
      path: page.path,
      markdownUrl: `${page.url}.md`,
      imageUrl: getPageImageUrl(page).url,
    };
  });

function Content({ path, markdownUrl }: { path: string; markdownUrl: string }) {
  const page = docs.getPage(path);
  if (!page) {
    throw new Error(`unknown page: ${path}`);
  }

  const { toc } = use(page.load());
  const MDX = page.body;

  return (
    <DocsPage toc={toc}>
      <DocsTitle>{page.title}</DocsTitle>
      <DocsDescription>{page.description}</DocsDescription>
      <div className="flex flex-row gap-2 items-center border-b -mt-4 pb-6">
        <MarkdownCopyButton markdownUrl={markdownUrl} />
        <ViewOptionsPopover
          markdownUrl={markdownUrl}
          githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/apps/fumadocs/content/docs/${encodeURI(path)}`}
        />
      </div>
      <DocsBody>
        <MDX components={useMDXComponents()} />
      </DocsBody>
      <SiteFooter path={path} />
    </DocsPage>
  );
}

function Page() {
  const { path, markdownUrl } = Route.useLoaderData();

  return (
    <Suspense>
      <Content path={path} markdownUrl={markdownUrl} />
    </Suspense>
  );
}
