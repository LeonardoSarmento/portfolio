import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@portfolio/ui/components/code-block";
import { useHighlightedCode } from "@portfolio/ui/hooks/use-highlighted-code";
import { useRef } from "react";

import { useFieldContext } from "../context";
import { FieldFrame } from "../field-frame";
import type { FrameProps } from "../field-frame";

type CodeFieldProps = FrameProps & {
  /** A language of `@portfolio/ui/lib/highlighter` (json, ts, bash, ...). */
  language?: string;
  rows?: number;
  placeholder?: string;
  /** The block's heading; defaults to the language. */
  title?: string;
};

/**
 * Code to write, in a code block: the text is highlighted as it is typed (a highlighted copy sits under a
 * transparent textarea that does the editing), with a button to copy it.
 */
export function CodeField({ label, description, hideLabel, hideError, required, error, className, language = "json", rows = 8, placeholder, title }: CodeFieldProps) {
  const field = useFieldContext<string>();
  const value = field.state.value ?? "";
  const lines = useHighlightedCode(value, language);
  const shown = useRef<HTMLPreElement>(null);

  return (
    <FieldFrame {...{ label, description, hideLabel, hideError, required, className, error }}>
      {(aria) => (
        <CodeBlock variant={aria["aria-invalid"] ? "destructive" : "default"}>
          <CodeBlockHeader>
            <CodeBlockTitle>{title ?? language.toUpperCase()}</CodeBlockTitle>
            <CodeBlockActions>
              <CodeBlockCopyButton value={value} disabled={value === ""} />
            </CodeBlockActions>
          </CodeBlockHeader>
          <div className="relative">
            <CodeBlockContent
              ref={shown}
              aria-hidden="true"
              tabIndex={-1}
              className="pointer-events-none max-h-72 overflow-hidden"
              // `rows` lines of the block's line height (leading-relaxed, 1.625), plus its padding.
              style={{ minHeight: `calc(${rows} * 1.625em + 1.25rem)` }}
            >
              {value === "" ? <CodeBlockLine>{"\n"}</CodeBlockLine> : lines.map((line, index) => <CodeBlockLine key={index}>{line}</CodeBlockLine>)}
            </CodeBlockContent>
            <textarea
              {...aria}
              value={value}
              placeholder={placeholder}
              spellCheck={false}
              wrap="off"
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
              onScroll={(event) => {
                if (shown.current) {
                  shown.current.scrollTop = event.currentTarget.scrollTop;
                  shown.current.scrollLeft = event.currentTarget.scrollLeft;
                }
              }}
              className="text-transparent caret-foreground placeholder:text-muted-foreground absolute inset-0 resize-none overflow-auto bg-transparent px-3 pt-2 pb-3 font-mono leading-relaxed whitespace-pre outline-none"
            />
          </div>
        </CodeBlock>
      )}
    </FieldFrame>
  );
}
