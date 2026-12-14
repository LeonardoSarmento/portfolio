import { postSlug } from "@portfolio/api/schemas/post";
import { useT } from "@/i18n/react";
import { createFileRoute, notFound, useNavigate, useParams, useSearch } from "@tanstack/react-router";

import { AttachmentSheet } from "@/components/posts/attachment-sheet";
import { Inbox } from "@/components/posts/inbox";
import { ActionsSheet } from "@/components/posts/mobile-sheets";
import { ShareSheet, TextSheet, TocSheet } from "@/components/posts/reader-sheets";
import { PostNotFound as PostMissing } from "@/components/ui/not-found";
import { ReadingPane } from "@/components/posts/reading-pane";
import { usePublicAttachments } from "@/lib/attachments";
import { parseVista } from "@/lib/library";
import type { Vista } from "@/lib/library";
import { createTranslate } from "@/i18n/translate";
import { pageMeta, postJsonLd } from "@/lib/seo";
import { AUTHOR_NAME, isNotFound, listPostsOptions, parseListSearch, postOptions, previewOf, usePost, usePosts } from "@/lib/posts";
import type { ListSearch } from "@/lib/posts";

type Panel = "sumario" | "texto" | "compartilhar";
/** `anexo` is the attachment's id (ids, not names: two attachments may share a name). */
type Search = ListSearch & { vista?: Vista; anexo?: string; acoes?: true; painel?: Panel };

export const Route = createFileRoute("/posts/$slug")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...parseListSearch(s),
    vista: parseVista(s.vista),
    anexo: typeof s.anexo === "string" ? s.anexo : undefined,
    acoes: s.acoes === true || s.acoes === "true" ? true : undefined,
    painel: s.painel === "sumario" || s.painel === "texto" || s.painel === "compartilhar" ? s.painel : undefined,
  }),
  loader: async ({ context, params }) => {
    const { queryClient, trpc } = context;
    // A slug the server would refuse (uppercase, underscore, too long) is "no such post", not a failure.
    // The list is still part of the page (the column beside it), so it loads before the 404.
    if (!postSlug.safeParse({ slug: params.slug }).success) {
      await Promise.allSettled([queryClient.ensureQueryData(listPostsOptions(trpc))]);
      throw notFound();
    }
    // Both are part of the page (the list is the column beside the post). Settling both first lets
    // the post decide 404 even when the list is slow; any other failure goes to the error state.
    const [, post] = await Promise.allSettled([
      queryClient.ensureQueryData(listPostsOptions(trpc)),
      queryClient.ensureQueryData(postOptions(trpc, params.slug)),
    ]);
    if (post.status === "rejected") {
      if (isNotFound(post.reason)) {throw notFound();}
      throw post.reason;
    }
  },
  // The post is in the query cache by now (the loader above waited for it): its own title, description, card and structured data.
  head: ({ match, params }) => {
    const { queryClient, trpc, i18n } = match.context;
    const post = queryClient.getQueryData(postOptions(trpc, params.slug).queryKey);
    if (!post) {
      return {};
    }
    const t = createTranslate(i18n.locale);
    const description = previewOf(post.body, 160) || t("brand.description");
    const title = `${post.subject} · ${t("brand.name")}`;
    return {
      meta: [
        { title },
        ...pageMeta({ title, description, path: `/posts/${post.slug}`, locale: i18n.locale, type: "article", siteName: t("brand.name") }),
        ...(post.publishedAt ? [{ property: "article:published_time", content: new Date(post.publishedAt).toISOString() }] : []),
        { property: "article:author", content: AUTHOR_NAME },
        ...post.labels.map((label) => ({ property: "article:tag", content: label })),
      ],
      scripts: [postJsonLd({ subject: post.subject, description, publishedAt: post.publishedAt ? new Date(post.publishedAt).toISOString() : null, slug: post.slug, locale: i18n.locale, author: AUTHOR_NAME })],
    };
  },
  notFoundComponent: PostNotFound,
  component: PostPage,
});

function PostNotFound() {
  const t = useT();
  // While the router is leaving this page for one that is still loading, this page's match is already gone: the strict
  // `Route.use*` hooks would throw (React recovers, but the console fills with errors). Render nothing for that moment.
  const params = useParams({ from: "/posts/$slug", shouldThrow: false });
  const search = useSearch({ from: "/posts/$slug", shouldThrow: false });
  if (!params || !search) {return null;}
  const { slug } = params;
  const { labels, de, ate, vista } = search;
  return (
    <Inbox labels={labels} de={de} ate={ate} vista={vista} slug={slug}>
      <PostMissing title={t("pages.postNotFound")} hint={t("pages.postNotFoundHint")} />
    </Inbox>
  );
}

function PostPage() {
  // While the router is leaving this page for one that is still loading, this page's match is already gone: the strict
  // `Route.use*` hooks would throw (React recovers, but the console fills with errors). Render nothing for that moment.
  const params = useParams({ from: "/posts/$slug", shouldThrow: false });
  const search = useSearch({ from: "/posts/$slug", shouldThrow: false });
  return params && search ? <PostPageContent slug={params.slug} search={search} /> : null;
}

function PostPageContent({ slug, search }: { slug: string; search: Search }) {
  const { labels, de, ate, vista, anexo, acoes, painel } = search;
  // The list's filters, kept on every step of the reader (attachment, panels, actions) so the list stays filtered.
  const filtro = { labels, de, ate, vista };
  const navigate = useNavigate();
  const { data: post } = usePost(slug);
  const { data: list } = usePosts();
  const { data: attachments } = usePublicAttachments(slug);
  // The first file or image of the post (the cover is not an attachment to open).
  const firstAttachment = attachments?.find((a) => a.kind !== "cover");
  // Newest first, like the list: "previous" is the one above, "next" the one below.
  const order = [...list].sort((a, b) => b.date.localeCompare(a.date)).map((p) => p.slug);
  const at = order.indexOf(slug);
  const prev = at > 0 ? order[at - 1] : undefined;
  const next = at >= 0 && at < order.length - 1 ? order[at + 1] : undefined;
  const close = () => void navigate({ to: ".", search: filtro, replace: true });
  return (
    <Inbox labels={labels} de={de} ate={ate} vista={vista} slug={slug} panelOpen={Boolean(anexo) || acoes === true || Boolean(painel)}>
      <ReadingPane
        post={post}
        prev={prev}
        next={next}
        onAttachment={(id) => void navigate({ to: ".", search: { ...filtro, anexo: id } })}
      />
      <AttachmentSheet slug={slug} id={anexo} onClose={close} onSelect={(id) => void navigate({ to: ".", search: { ...filtro, anexo: id }, replace: true })} />
      <TocSheet open={painel === "sumario"} onClose={close} body={post.body} />
      <TextSheet open={painel === "texto"} onClose={close} />
      <ShareSheet open={painel === "compartilhar"} onClose={close} title={post.subject} path={`/posts/${slug}`} />
      <ActionsSheet open={acoes === true} onClose={close} onPanel={(p) => void navigate({ to: ".", search: { ...filtro, painel: p }, replace: true })} post={post} onAttachments={() => { if (firstAttachment) {void navigate({ to: ".", search: { ...filtro, anexo: firstAttachment.id } });} }} />
    </Inbox>
  );
}
