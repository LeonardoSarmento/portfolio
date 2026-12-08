import { Button } from "@portfolio/ui/components/button";
import { stripHtmlComments } from "@portfolio/ui/lib/markdown-source";
import { Markdown } from "@tanstack/markdown/react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ComponentProps } from "react";

import { highlightMarkdownCode, markdownThemeCss } from "@/lib/markdown-highlighter";

// A code block with a button that copies its text (H7). The text is read from the rendered <code>,
// so what lands on the clipboard is exactly what the reader sees, without the highlighter's markup.
function CodeBlock({ children, ...props }: ComponentProps<"pre">) {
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

  return (
    <div className="group/code relative" data-testid="code-block">
      <pre ref={pre} {...props}>
        {children}
      </pre>
      <Button
        type="button"
        variant="secondary"
        size="xs"
        onClick={copy}
        aria-label="Copiar código"
        className="absolute top-2 right-2 opacity-70 transition-opacity hover:opacity-100 focus-visible:opacity-100"
      >
        {state === "copied" ? <CheckIcon /> : <CopyIcon />}
        <span aria-live="polite">
          {state === "copied" ? "Copiado" : state === "failed" ? "Não foi possível" : "Copiar"}
        </span>
      </Button>
    </div>
  );
}

// @tanstack/markdown escapes raw HTML and removes unsafe URLs by default, and renders to React
// elements (no HTML string, no dangerouslySetInnerHTML). Comments are dropped first: escaped, they
// would show up as text.
export function MarkdownBody({ children }: { children: string }) {
  return (
    <div className="markdown-renderer typeset typeset-docs max-w-[42em]">
      <style href="markdown-highlight" precedence="default">
        {markdownThemeCss}
      </style>
      <Markdown highlighter={highlightMarkdownCode} components={{ pre: CodeBlock }}>
        {stripHtmlComments(children)}
      </Markdown>
    </div>
  );
}
