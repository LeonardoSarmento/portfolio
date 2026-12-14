import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useT } from "@/i18n/react";
import type { ReactNode } from "react";

import { AmbientBackground } from "@/components/layout/ambient";
import { BottomNav } from "@/components/layout/mobile-nav";
import { FirstVisitSheets } from "@/components/onboarding/first-visit-sheets";
import { useIsPhone } from "@/lib/first-visit";
import { FilterSheet } from "@/components/posts/mobile-sheets";
import { InboxDesktopHeader } from "@/components/posts/inbox-desktop-header";
import { InboxEmpty } from "@/components/posts/inbox-empty";
import { InboxLabelChips } from "@/components/posts/inbox-label-chips";
import { InboxList } from "@/components/posts/inbox-list";
import { InboxNewPostsButton } from "@/components/posts/inbox-new-posts-button";
import { InboxOfflineBanner } from "@/components/posts/inbox-offline-banner";
import { InboxPhoneHeader } from "@/components/posts/inbox-phone-header";
import { InboxPhoneSearch } from "@/components/posts/inbox-phone-search";
import { InboxPhoneTabs } from "@/components/posts/inbox-phone-tabs";
import { InboxPullIndicator } from "@/components/posts/inbox-pull-indicator";
import { InboxSearchField } from "@/components/posts/inbox-search-field";
import { InboxUndoToast } from "@/components/posts/inbox-undo-toast";
import { PeriodFilter } from "@/components/posts/period-filter";
import { unarchive } from "@/lib/list-state";
import { useArchiveUndo } from "@/lib/use-archive-undo";
import { useInboxFilters } from "@/lib/use-inbox-filters";
import { useInboxHotkeys } from "@/lib/use-inbox-hotkeys";
import { useNewPostsCount } from "@/lib/use-new-posts-count";
import { usePullToRefresh } from "@/lib/use-pull-to-refresh";
import { LABEL_COLORS } from "@/lib/mock";
import { useOnline, useTriage } from "@/lib/list-state";
import { useReadLater } from "@/lib/library";
import type { Vista } from "@/lib/library";
import { usePosts } from "@/lib/posts";
import { useReadSlugs } from "@/lib/read-state";
import { cn } from "@/lib/utils";

/**
 * The inbox: the list of posts with its filters, search, pull to refresh and keys, beside the open
 * post (`children`). The state and the rules live in lib/use-inbox-*; this file only composes them.
 */
export function Inbox({
  labels: labelsCsv,
  de,
  ate,
  vista,
  slug,
  shortcuts = true,
  panelOpen = false,
  children,
}: {
  /** Comma-separated labels from the URL: a post must have every one (AND). */
  labels?: string;
  /** The period, ISO days, both ends inclusive (by the author's day). */
  de?: string;
  ate?: string;
  /** One of the sidebar's views (board 01): only unread, starred or saved-for-later posts. */
  vista?: Vista;
  slug?: string;
  /** Off while something sits over the list and owns the keyboard but not Esc (the compose window). */
  shortcuts?: boolean;
  /** A sheet is open over the page (attachment, actions): it owns every key, Esc included. */
  panelOpen?: boolean;
  children: ReactNode;
}) {
  const t = useT();
  const { data: posts } = usePosts();
  const read = useReadSlugs();
  const later = useReadLater();
  const triage = useTriage();
  const online = useOnline();
  const navigate = useNavigate();
  const [filterSheet, setFilterSheet] = useState(false);
  const searchField = useRef<HTMLInputElement>(null);

  const view = useInboxFilters({ posts, read, later, triage, online, labelsCsv, de, ate, vista });
  const pull = usePullToRefresh({ online });
  const undo = useArchiveUndo();
  const fresh = useNewPostsCount(posts);

  useInboxHotkeys({
    rows: view.rows,
    slug,
    filtro: view.filtro,
    panelOpen,
    shortcuts,
    filterSheetOpen: filterSheet,
    searchField,
  });

  // On phones the list and the reading pane are separate screens (H11).
  const reading = slug !== undefined;
  const colorOf = (l: string) => LABEL_COLORS[Math.max(view.labels.indexOf(l), 0) % LABEL_COLORS.length]!;

  // A phone shows one pane at a time: with the list on screen the reading pane (the <main>) is hidden, so the list is the main landmark.
  const phone = useIsPhone();

  return (
    <div className="font-ui flex h-full min-h-0 text-sm">
      <section
        role={phone && !reading ? "main" : undefined}
        aria-label={t("inbox.list")}
        className={cn("border-line relative min-w-0 flex-none flex-col border-r md:flex md:w-[340px]", reading ? "hidden" : "flex w-full")}
      >
        <InboxDesktopHeader unreadOnly={view.unreadOnly} onToggleUnread={() => view.setUnreadOnly((v) => !v)} />
        <InboxPhoneHeader ativos={view.ativos} onOpenFilters={() => setFilterSheet(true)} />
        <InboxSearchField term={view.term} onTermChange={view.setTerm} inputRef={searchField} />
        <div className="hidden px-4 pt-2.5 md:block">
          <PeriodFilter compact de={de} ate={ate} onChange={(nde, nate) => void navigate({ to: "/posts", search: { ...view.filtro, de: nde, ate: nate } })} />
        </div>
        <InboxPhoneSearch online={online} />
        {!online ? <InboxOfflineBanner /> : null}
        <InboxLabelChips labels={view.labels} labelList={view.labelList} filtro={view.filtro} />
        <InboxPhoneTabs
          tab={view.tab}
          onPickTab={view.pickTab}
          unreadCount={view.unreadCount}
          labelList={view.labelList}
          filtro={view.filtro}
        />
        <InboxPullIndicator pull={pull.pull} refreshing={pull.refreshing} dragging={pull.dragging} />
        <InboxList
          listRef={pull.listRef}
          touchHandlers={pull.touchHandlers}
          rows={view.rows}
          selectedSlug={slug}
          online={online}
          sort={view.sort}
          groupOf={view.groupOf}
          isStarred={(s) => triage.isStarred(s)}
          isRead={(s) => read.has(s)}
          filtro={view.filtro}
          vista={vista}
          colorOf={colorOf}
          onArchive={vista === "arquivadas" ? unarchive : undo.archiveWithUndo}
          empty={
            <InboxEmpty
              labelList={view.labelList}
              filtersActive={Boolean(view.labelList.length > 0 || de || ate || view.unreadOnly || view.needle)}
              vista={vista}
              onClearFilters={() => {
                view.setUnreadOnly(false);
                view.setTerm("");
              }}
            />
          }
        />
        {fresh.count > 0 ? (
          <InboxNewPostsButton
            count={fresh.count}
            onShow={() => {
              pull.listRef.current?.scrollTo({ top: 0, behavior: "smooth" });
              fresh.clear();
            }}
          />
        ) : null}
        {undo.undo ? <InboxUndoToast onUndo={undo.restore} /> : null}
        <div className="md:hidden">
          <BottomNav />
        </div>
      </section>
      <FirstVisitSheets listShowing={!reading} />
      <FilterSheet
        open={filterSheet}
        onClose={() => setFilterSheet(false)}
        labels={[...posts.flatMap((p) => p.labels).reduce((m, l) => m.set(l, (m.get(l) ?? 0) + 1), new Map<string, number>())]}
        selected={view.labelList}
        onLabels={(next) => void navigate({ to: "/posts", search: { ...view.filtro, labels: next.join(",") || undefined } })}
        de={de}
        ate={ate}
        onPeriod={(nde, nate) => void navigate({ to: "/posts", search: { ...view.filtro, de: nde, ate: nate } })}
        sort={view.sort}
        onSort={view.setSort}
        unreadOnly={view.unreadOnly}
        onUnreadOnly={view.setUnreadOnly}
        count={view.rows.length}
        onClear={() => {
          view.setSort("recent");
          view.setUnreadOnly(false);
          void navigate({ to: "/posts", search: { vista } });
        }}
      />

      <main data-scroll-root className={cn("relative isolate min-w-0 flex-1 flex-col overflow-y-auto md:flex", reading ? "flex" : "hidden")}>
        <AmbientBackground />
        {children}
      </main>
    </div>
  );
}
