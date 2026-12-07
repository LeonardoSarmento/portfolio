import { stripHtmlComments } from "@portfolio/ui/lib/markdown-source";
import { Markdown } from "@tanstack/markdown/react";

import { highlightMarkdownCode, markdownThemeCss } from "@/lib/markdown-highlighter";

// @tanstack/markdown escapes raw HTML and removes unsafe URLs by default, and renders to React
// elements (no HTML string, no dangerouslySetInnerHTML). Comments are dropped first: escaped, they
// would show up as text.
export function MarkdownBody({ children }: { children: string }) {
  return (
    <div className="markdown-renderer typeset typeset-docs max-w-[42em]">
      <style href="markdown-highlight" precedence="default">
        {markdownThemeCss}
      </style>
      <Markdown highlighter={highlightMarkdownCode}>{stripHtmlComments(children)}</Markdown>
    </div>
  );
}
