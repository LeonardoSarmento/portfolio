import { createServerFn } from "@tanstack/react-start";
import type * as PageTree from "fumadocs-core/page-tree";

import { i18n } from "./i18n";
import { source } from "./source";

export type BrowseItem = {
  url: string;
  title: string;
  /** First URL segment after /docs: produto, arquitetura, ... */
  tag: string;
  /** Folder names between the section and the page. */
  trail: Array<string>;
};

function tagOf(url: string) {
  const segments = url.split("/").filter(Boolean);
  const docsAt = segments.indexOf("docs");
  return segments[docsAt + 1] ?? "geral";
}

function nameOf(node: { name?: unknown }) {
  return typeof node.name === "string" ? node.name : "";
}

/** Every page in sidebar order, so the empty search can show what exists. */
export const getBrowseItems = createServerFn({ method: "GET" })
  .validator((lang?: string) => lang ?? i18n.defaultLanguage)
  .handler(({ data: lang }): Array<BrowseItem> => {
    const titles = new Map(source.getPages(lang).map((page) => [page.url, page.data.title]));
    const items: Array<BrowseItem> = [];

    const walk = (nodes: Array<PageTree.Node>, trail: Array<string>) => {
      for (const node of nodes) {
        if (node.type === "page") {
          items.push({
            url: node.url,
            title: titles.get(node.url) ?? nameOf(node),
            tag: tagOf(node.url),
            trail,
          });
        } else if (node.type === "folder") {
          if (node.index) {
            items.push({
              url: node.index.url,
              title: titles.get(node.index.url) ?? nameOf(node.index),
              tag: tagOf(node.index.url),
              trail,
            });
          }
          // The first level is the section itself (a root folder): not part of the trail.
          walk(node.children, node.root ? [] : [...trail, nameOf(node)]);
        }
      }
    };

    walk(source.getPageTree(lang).children, []);
    return items;
  });
