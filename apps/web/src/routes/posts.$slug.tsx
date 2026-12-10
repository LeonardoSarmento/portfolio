import { postSlug } from "@portfolio/api/schemas/post";
import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";

import { AttachmentSheet } from "@/components/attachment-sheet";
import { Inbox } from "@/components/inbox";
import { ActionsSheet } from "@/components/mobile-sheets";
import { ShareSheet, TextSheet, TocSheet } from "@/components/reader-sheets";
import { PostNotFound as PostMissing } from "@/components/not-found";
import { ReadingPane } from "@/components/reading-pane";
import { mockAttachments } from "@/lib/mock";
import { parseVista } from "@/lib/library";
import type { Vista } from "@/lib/library";
import { isNotFound, listPostsOptions, postOptions, usePost, usePosts } from "@/lib/posts";

type Panel = "sumario" | "texto" | "compartilhar";
type Search = { label?: string; vista?: Vista; anexo?: string; acoes?: true; painel?: Panel };

export const Route = createFileRoute("/posts/$slug")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    label: typeof s.label === "string" ? s.label : undefined,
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
  notFoundComponent: PostNotFound,
  component: PostPage,
});

function PostNotFound() {
  const { slug } = Route.useParams();
  const { label, vista } = Route.useSearch();
  return (
    <Inbox label={label} vista={vista} slug={slug}>
      <PostMissing title="Post não encontrado" hint="O endereço pode ter mudado, ou o post virou rascunho." />
    </Inbox>
  );
}

function PostPage() {
  const { slug } = Route.useParams();
  const { label, vista, anexo, acoes, painel } = Route.useSearch();
  const navigate = useNavigate();
  const { data: post } = usePost(slug);
  const { data: list } = usePosts();
  // Newest first, like the list: "previous" is the one above, "next" the one below.
  const order = [...list].sort((a, b) => b.date.localeCompare(a.date)).map((p) => p.slug);
  const at = order.indexOf(slug);
  const prev = at > 0 ? order[at - 1] : undefined;
  const next = at >= 0 && at < order.length - 1 ? order[at + 1] : undefined;
  const close = () => void navigate({ to: ".", search: { label, vista }, replace: true });
  return (
    <Inbox label={label} vista={vista} slug={slug} panelOpen={Boolean(anexo) || acoes === true || Boolean(painel)}>
      <ReadingPane
        post={post}
        prev={prev}
        next={next}
        onAttachment={(name) => void navigate({ to: ".", search: { label, anexo: name } })}
      />
      <AttachmentSheet slug={slug} name={anexo} onClose={close} onSelect={(name) => void navigate({ to: ".", search: { label, anexo: name }, replace: true })} />
      <TocSheet open={painel === "sumario"} onClose={close} body={post.body} />
      <TextSheet open={painel === "texto"} onClose={close} />
      <ShareSheet open={painel === "compartilhar"} onClose={close} title={post.subject} path={`/posts/${slug}`} />
      <ActionsSheet open={acoes === true} onClose={close} onPanel={(p) => void navigate({ to: ".", search: { label, painel: p }, replace: true })} post={post} onAttachments={() => { const first = mockAttachments(slug)[0]; if (first) {void navigate({ to: ".", search: { label, anexo: first.name } });} }} />
    </Inbox>
  );
}
