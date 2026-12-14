import { CoverImage } from "@/components/ui/cover-image";
import { toast } from "@portfolio/ui/components/toast";
import { outlineOf, readingMinutes } from "@portfolio/ui/lib/markdown-outline";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { useActiveHeading } from "@/lib/active-heading";

import { PageHeader } from "@/components/layout/page-header";
import { KeepReading } from "@/components/posts/keep-reading";
import { ProgressBar } from "@/components/posts/reading-progress";
import { ViewAs } from "@/components/posts/view-as-switch";
import { AuthorAvatar } from "@/components/ui/author-avatar";
import { MarkdownBody } from "@/components/ui/markdown";
import { ICON, PathIcon } from "@/components/ui/path-icon";
import { coverFor } from "@/lib/covers";
import { useDates, useI18n } from "@/i18n/react";
import { formatSize, usePublicAttachments } from "@/lib/attachments";
import { archive, toggleStar, unarchive, useTriage } from "@/lib/list-state";
import { toggleReadLater, useReadLater } from "@/lib/library";
import { markRead } from "@/lib/read-state";
import { readerVars, useReaderPrefs } from "@/lib/reader-prefs";
import { useAuthorAccess } from "@/lib/author";
import { openContact } from "@/lib/contact-sheet";
import { useProfile } from "@/lib/settings";
import { AUTHOR_NAME, dayOf } from "@/lib/posts";
import { cn } from "@/lib/utils";

type Full = { id: string; slug: string; subject: string; body: string; labels: Array<string>; publishedAt: string | null; cover: string | null };

const iconButton =
  "text-soft flex size-9 items-center justify-center rounded-lg hover:[@media(hover:hover)]:bg-selected active:scale-[0.97]";
const chip = "border-line-3 text-soft rounded-full border px-2 py-px text-[11px] whitespace-nowrap";

export function ReadingPane({ post, prev, next, onAttachment }: { post: Full; prev?: string; next?: string; onAttachment: (id: string) => void }) {
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const { longDay } = useDates();
  const profile = useProfile();
  const { author: isAuthor } = useAuthorAccess();
  const triage = useTriage();
  const starred = triage.isStarred(post.slug);
  const later = useReadLater().has(post.slug);
  const archived = triage.isArchived(post.slug);
  const archiveThis = () => {
    if (archived) {
      unarchive(post.slug);
      toast.success(t("reader.restoredToast"));
      return;
    }
    archive(post.slug);
    toast.success(t("reader.archivedToast"), { action: { label: t("reader.undo"), onAction: () => unarchive(post.slug) } });
    void navigate({ to: "/posts", search: {} });
  };
  const day = dayOf(post.publishedAt);
  const outline = outlineOf(post.body).filter((i) => i.depth === 2);
  const active = useActiveHeading(outline.map((i) => i.id));
  // The cover is not an attachment to list: it has its own figure above the text.
  const attachmentsQuery = usePublicAttachments(post.slug);
  const attachments = (attachmentsQuery.data ?? []).filter((a) => a.kind !== "cover");
  const prefs = useReaderPrefs();

  const root = useRef<HTMLDivElement>(null);

  useEffect(() => markRead(post.slug), [post.slug]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t("common.linkCopied"));
    } catch {
      toast.error(t("common.copyLinkFailed"));
    }
  };
  const go = (slug?: string) => slug && void navigate({ to: "/posts/$slug", params: { slug }, search: {} });

  return (
    <div ref={root} className="flex min-h-full shrink-0 flex-col">
      {/* desktop toolbar */}
      <PageHeader
        className="hidden md:flex"
        trail={[{ label: t("nav.posts"), to: "/posts" }, { label: post.subject }]}
        meta={<span>{t("reader.minutesRead", readingMinutes(post.body))} · {longDay(day)}</span>}
      >
        <button type="button" aria-label={t("reader.star")} aria-pressed={starred} onClick={() => toggleStar(post.slug)} className={iconButton}>
          <PathIcon d={ICON.star} fill={starred ? "currentColor" : "none"} className={starred ? "text-signal" : ""} />
        </button>
        <button type="button" aria-label={t("nav.readLater")} aria-pressed={later} onClick={() => toggleReadLater(post.slug)} className={iconButton}>
          <PathIcon d="M6 3h12v18l-6-4-6 4z" fill={later ? "currentColor" : "none"} className={later ? "text-signal" : ""} />
        </button>
        <button type="button" aria-label={t("common.copyLink")} onClick={copyLink} className={iconButton}>
          <PathIcon d={ICON.link} />
        </button>
        <button type="button" aria-label={archived ? t("reader.unarchive") : t("reader.archive")} aria-pressed={archived} onClick={archiveThis} className={iconButton}>
          <PathIcon d={ICON.archive} />
        </button>
        {isAuthor ? (
          <Link to="/escrever/$id" params={{ id: post.id }} data-press className="border-line-3 text-foreground inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[13px] active:scale-[0.97]">
            {t("reader.edit")}<span className="text-dim text-[11px] max-2xl:hidden">{t("reader.authorOnly")}</span>
          </Link>
        ) : null}
        <ViewAs />
        <span aria-hidden="true" className="bg-line mx-1.5 h-5 w-px max-2xl:hidden" />
        <span className="flex-none text-xs whitespace-nowrap max-2xl:hidden">J ↓ &nbsp; K ↑ &nbsp; Esc</span>
      </PageHeader>

      {/* phone header: stays on top while the post scrolls, with the reading progress above it */}
      <div className="bg-background sticky top-0 z-10 md:hidden">
      <ProgressBar scope={root} reset={post.slug} post={post} />
      <header className="border-line flex items-center gap-1 border-b px-2 py-2.5">
        <Link to="/posts" search={{}} aria-label={t("reader.backToInbox")} className="flex size-11 items-center justify-center">
          <PathIcon d="M15 5l-7 7 7 7" size={22} strokeWidth={2} />
        </Link>
        <Link to="." search={(prev) => ({ label: prev.label, painel: "sumario" })} aria-label={t("reader.openToc")} className="text-soft flex min-h-11 min-w-0 flex-1 items-center truncate px-2 text-[13px]">
          <span className="truncate">{post.subject}</span>
        </Link>
        <Link to="." search={(prev) => ({ label: prev.label, painel: "texto" })} aria-label={t("reader.adjustText")} className="flex size-11 items-center justify-center text-[15px] font-semibold">
          Aa
        </Link>
        <Link to="." search={(prev) => ({ label: prev.label, painel: "compartilhar" })} aria-label={t("common.share")} className="flex size-11 items-center justify-center">
          <PathIcon d="M12 16V4M7 9l5-5 5 5M5 14v5h14v-5" size={20} />
        </Link>
        <Link to="." search={(prev) => ({ label: prev.label, acoes: true })} aria-label={t("reader.moreActions")} className="flex size-11 items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
        </Link>
      </header>
      </div>

      <div className="flex items-start gap-10 px-[18px] py-5 md:px-10 md:pt-6 md:pb-10">
        <article className="min-w-0 max-w-[700px] flex-1">
          {/* cover: the one the author sent in the editor; no cover, no figure (also on the phone) */}
          {(post.cover ?? coverFor("posts", post.slug)) ? (
            <figure className="mb-7 hidden md:block">
              <CoverImage priority sizes="(min-width: 1280px) 820px, 100vw" src={post.cover ?? coverFor("posts", post.slug)!} alt={t("reader.coverAlt", post.subject)} className="border-line aspect-[16/6] w-full rounded-[14px] border object-cover" />
              <figcaption className="text-dim mt-2 text-xs">{t("reader.coverCaption")}</figcaption>
            </figure>
          ) : null}

          <h1 className="font-display m-0 mb-4 text-2xl leading-tight font-extrabold tracking-tight text-balance md:text-[32px] md:leading-[1.15]">{post.subject}</h1>
          <div className="border-line mb-5 flex items-center gap-3 md:mb-7 md:border-b md:pb-5">
            <AuthorAvatar size={40} />
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{AUTHOR_NAME}</div>
              <div className="text-dim text-xs tabular-nums">
                {t("reader.to")} · {longDay(day)} <span data-testid="reading-time">· {t("reader.minutesRead", readingMinutes(post.body))}</span>
              </div>
            </div>
            <span className="hidden gap-1.5 md:flex">
              {post.labels.slice(0, 3).map((l) => (
                <Link key={l} to="/posts" search={{ label: l }} className={chip}>{l}</Link>
              ))}
            </span>
          </div>

          <div style={readerVars(prefs)}>
            <MarkdownBody variant="inbox">{post.body}</MarkdownBody>
          </div>

          <div className="border-line mt-8 hidden items-center gap-3.5 rounded-[14px] border p-[18px] md:flex">
            <AuthorAvatar size={48} />
            <div className="flex-1">
              <div className="font-semibold">{AUTHOR_NAME}</div>
              <div className="text-dim text-[13px]">{profile.tagline ?? t("reader.taglineFallback")}</div>
            </div>
            <button type="button" onClick={() => openContact()} data-press className="bg-cta inline-flex h-10 items-center rounded-lg px-[18px] font-semibold text-white active:scale-[0.97]">{t("reader.reply")}</button>
          </div>
        </article>

        <aside aria-label={t("reader.inThisEmail")} className="sticky top-6 hidden w-[190px] flex-none text-[13px] xl:block">
          {outline.length > 0 ? (
            <>
              <div className="text-faint mb-2.5 text-[11px] tracking-[0.06em] uppercase">{t("reader.inThisEmail")}</div>
              <div className="border-line flex flex-col gap-0.5 border-l">
                {outline.map((item) => (
                  <a key={item.id} href={`#${item.id}`} aria-current={active === item.id ? "location" : undefined} className={cn("-ml-px px-3 py-[5px]", active === item.id ? "border-l-signal text-foreground border-l-2" : "text-dim")}>
                    {item.text}
                  </a>
                ))}
              </div>
            </>
          ) : null}
          {attachmentsQuery.isPending || attachmentsQuery.isError || attachments.length > 0 ? (
            <>
              <div className="text-faint mt-[22px] mb-2 text-[11px] tracking-[0.06em] uppercase">{t("reader.attachments")}</div>
              {attachmentsQuery.isPending ? (
                <div className="flex flex-col gap-1.5" role="status" aria-label={t("reader.loadingAttachments")}>
                  <div className="bg-field-2 h-9 animate-pulse rounded-lg" />
                  <div className="bg-field-2 h-9 animate-pulse rounded-lg" />
                </div>
              ) : attachmentsQuery.isError ? (
                <button type="button" onClick={() => void attachmentsQuery.refetch()} className="text-dim border-line rounded-lg border px-2.5 py-2 text-left text-xs">
                  {t("reader.attachmentsFailed")}
                </button>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {attachments.map((a) => (
                    <button key={a.id} type="button" onClick={() => onAttachment(a.id)} className="border-line text-foreground flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs">
                      <span className="flex-1 truncate" title={a.name}>{a.name}</span>
                      <span className="text-dim flex-none">{formatSize(a.size, locale)}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : null}
          <KeepReading post={post} prev={prev} next={next} />
        </aside>
      </div>

      {/* phone footer */}
      <footer className="border-line bg-side sticky bottom-0 mt-auto flex gap-2.5 border-t px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] md:hidden">
        <button type="button" aria-label={t("reader.previousPost")} disabled={!prev} onClick={() => go(prev)} className="border-line-3 flex size-12 flex-none items-center justify-center rounded-[10px] border disabled:opacity-40">
          <PathIcon d="M15 6l-6 6 6 6" size={20} strokeWidth={2} />
        </button>
        <button type="button" onClick={() => openContact()} data-press className="bg-cta flex h-12 flex-1 items-center justify-center rounded-[10px] font-semibold text-white active:scale-[0.97]">{t("reader.reply")}</button>
        <button type="button" aria-label={t("reader.nextPost")} disabled={!next} onClick={() => go(next)} className="border-line-3 flex size-12 flex-none items-center justify-center rounded-[10px] border disabled:opacity-40">
          <PathIcon d="M9 6l6 6-6 6" size={20} strokeWidth={2} />
        </button>
        <button type="button" aria-label={archived ? t("reader.unarchive") : t("reader.archive")} aria-pressed={archived} onClick={archiveThis} className="border-line-3 flex size-12 flex-none items-center justify-center rounded-[10px] border active:scale-[0.97]">
          <PathIcon d={ICON.archive} size={20} />
        </button>
      </footer>
    </div>
  );
}
