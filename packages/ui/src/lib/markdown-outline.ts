import { parseMarkdown } from "@tanstack/markdown";
import type { InlineNode } from "@tanstack/markdown";

import { stripHtmlComments } from "./markdown-source";

export type OutlineItem = { id: string; text: string; depth: 2 | 3 };

const WORDS_PER_MINUTE = 200;

function plain(nodes: ReadonlyArray<InlineNode>): string {
  return nodes
    .map((node) => {
      if ("value" in node && typeof node.value === "string") {
        return node.value;
      }
      if ("children" in node && Array.isArray(node.children)) {
        return plain(node.children as ReadonlyArray<InlineNode>);
      }
      return "";
    })
    .join("");
}

/**
 * The h2 and h3 of a post, with the same ids the renderer puts on the headings (both come from the
 * same parser). The h1 is the post subject, so it is not part of the outline.
 */
export function outlineOf(markdown: string): Array<OutlineItem> {
  const items: Array<OutlineItem> = [];
  for (const node of parseMarkdown(stripHtmlComments(markdown)).children) {
    if (node.type === "heading" && (node.depth === 2 || node.depth === 3) && node.id) {
      items.push({ id: node.id, text: plain(node.children), depth: node.depth });
    }
  }
  return items;
}

/** Whole minutes to read a post, at least one. Code and prose count the same: both are read. */
export function readingMinutes(markdown: string): number {
  const words = stripHtmlComments(markdown)
    .replaceAll(/[`*_#>|~-]+/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}
