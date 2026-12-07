import { gitConfig } from "@/lib/shared";

const repoUrl = `https://github.com/${gitConfig.user}/${gitConfig.repo}`;

/** Quiet footer under each page: where the source lives and how to propose a fix. */
export function SiteFooter({ path }: { path: string }) {
  return (
    <footer className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t pt-4 text-xs text-fd-muted-foreground">
      <span>
        Portfólio v2 · branch{" "}
        <code className="rounded bg-fd-muted px-1.5 py-0.5">{gitConfig.branch}</code>
      </span>
      <span className="flex items-center gap-4">
        <a
          className="underline-offset-4 hover:text-fd-foreground hover:underline"
          href={`${repoUrl}/blob/${gitConfig.branch}/apps/fumadocs/content/docs/${encodeURI(path)}`}
        >
          Editar esta página
        </a>
        <a className="underline-offset-4 hover:text-fd-foreground hover:underline" href={repoUrl}>
          Código-fonte
        </a>
      </span>
    </footer>
  );
}
