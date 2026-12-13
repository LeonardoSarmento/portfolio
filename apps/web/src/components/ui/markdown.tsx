import { SectionBoundary } from "@/components/structure/section-boundary";
import { stripHtmlComments } from "@portfolio/ui/lib/markdown-source";
import { Markdown } from "@tanstack/markdown/react";
import { useEffect, useRef, useState } from "react";
import type { ComponentProps } from "react";

import { highlightMarkdownCode, markdownThemeCss } from "@/lib/markdown-highlighter";
import { useT } from "@/i18n/react";

// A code block with a button that copies its text (H7). The text is read from the rendered <code>,
// so what lands on the clipboard is exactly what the reader sees, without the highlighter's markup.
function CodeBlock({ children, ...props }: ComponentProps<"pre">) {
  const t = useT();
  const pre = useRef<HTMLPreElement>(null);
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") {return;}
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pre.current?.textContent ?? "");
      setState("copied");
    } catch {
      // Insecure context or denied permission: say so instead of pretending.
      setState("failed");
    }
  };

  const lang = (props as Record<string, string | undefined>)["data-lang"];
  const file = (props as Record<string, string | undefined>)["data-filename"];
  return (
    <div className="border-line mb-[1.4em] overflow-hidden rounded-xl border font-ui" data-testid="code-block">
      <div className="bg-field-2 border-line text-dim flex items-center gap-2 border-b px-3.5 py-2 text-xs">
        <span className="min-w-0 flex-1 truncate">{file ?? lang ?? t("common.code")}</span>
        {file && lang ? <span>{lang}</span> : null}
        <button
          type="button"
          onClick={copy}
          aria-label={t("states.copyCode")}
          className="border-line-3 text-soft rounded-md border px-2 py-0.5 text-xs active:scale-[0.97]"
        >
          <span aria-live="polite">
            {state === "copied" ? t("states.copied") : state === "failed" ? t("states.copyFailedShort") : t("states.copy")}
          </span>
        </button>
      </div>
      <pre ref={pre} {...props} className={`${props.className ?? ""} !m-0 !rounded-none !border-0`}>
        {children}
      </pre>
    </div>
  );
}

// @tanstack/markdown escapes raw HTML and removes unsafe URLs by default, and renders to React
// elements (no HTML string, no dangerouslySetInnerHTML). Comments are dropped first: escaped, they
// would show up as text.
function MarkdownBodyContent({ children, variant = "doc" }: { children: string; variant?: "doc" | "inbox" }) {
  return (
    // The posts and projects are the author's own text, written in Portuguese whatever the page's language.
    <div lang="pt-BR" className={`markdown-renderer typeset typeset-docs ${variant === "inbox" ? "inbox-prose" : "max-w-[42em]"}`}>
      <style href="markdown-highlight" precedence="default">
        {markdownThemeCss}
      </style>
      <Markdown highlighter={highlightMarkdownCode} components={{ pre: CodeBlock }}>
        {stripHtmlComments(children)}
      </Markdown>
    </div>
  );
}

/** The post's text. A piece of Markdown the renderer cannot draw leaves a line saying so, not a blank page. */
export function MarkdownBody(props: { children: string; variant?: "doc" | "inbox" }) {
  return (
    <SectionBoundary label="o texto">
      <MarkdownBodyContent {...props} />
    </SectionBoundary>
  );
}
