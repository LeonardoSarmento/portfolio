"use client";

import { useFetchSearch } from "fumadocs-core/search/client";
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogFooter,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  TagsList,
  TagsListItem,
} from "fumadocs-ui/components/dialog/search";
import type { SearchItemType, SharedProps } from "fumadocs-ui/components/dialog/search";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import { useEffect, useMemo, useState } from "react";

import type { BrowseItem } from "@/lib/browse";
import { getBrowseItems } from "@/lib/browse";

import { searchLinks, searchTags } from "@/lib/search-tags";

/** Search dialog with a locale filter and one filter chip per documentation section. */
export default function DocsSearchDialog(props: SharedProps) {
  const { locale } = useI18n();
  const [tag, setTag] = useState<string | undefined>();
  const search = useFetchSearch({ locale, tag });
  const lang = locale === "en" ? "en" : "pt";
  const labels = searchTags[lang];
  const [pages, setPages] = useState<Array<BrowseItem>>([]);

  useEffect(() => {
    getBrowseItems({ data: locale }).then(setPages, () => setPages([]));
  }, [locale]);

  // Shown while the box is empty: sections and shortcuts, or every page of the chosen section.
  const defaultItems = useMemo<Array<SearchItemType>>(() => {
    if (tag) {
      return pages
        .filter((page) => page.tag === tag)
        .map((page) => ({
          id: page.url,
          type: "page" as const,
          url: page.url,
          content: page.title,
          breadcrumbs: [labels[tag as keyof typeof labels] ?? tag, ...page.trail],
        }));
    }
    const prefix = lang === "en" ? "/en/docs" : "/docs";
    return [
      ...searchLinks[lang].map(([content, url]) => ({
        id: `link:${url}`,
        type: "page" as const,
        url,
        content,
        breadcrumbs: [lang === "en" ? "Shortcuts" : "Atalhos"],
      })),
      ...Object.entries(labels).map(([value, content]) => ({
        id: `section:${value}`,
        type: "page" as const,
        url: `${prefix}/${value}`,
        content,
        breadcrumbs: [lang === "en" ? "Sections" : "Seções"],
      })),
    ];
  }, [tag, pages, labels, lang]);

  return (
    <SearchDialog {...search} {...props}>
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList defaultItems={defaultItems} />
        <SearchDialogFooter className="flex flex-row">
          <TagsList tag={tag} onTagChange={setTag}>
            {Object.entries(labels).map(([value, label]) => (
              <TagsListItem key={value} value={value}>
                {label}
              </TagsListItem>
            ))}
          </TagsList>
        </SearchDialogFooter>
      </SearchDialogContent>
    </SearchDialog>
  );
}
