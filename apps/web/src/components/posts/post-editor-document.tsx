import { SectionBoundary } from "@/components/structure/section-boundary";
import { lazy, Suspense } from "react";
import type { ReactNode } from "react";

import { MarkdownBody } from "@/components/ui/markdown";
import type { Mode } from "@/lib/post-draft";
import { useT } from "@/i18n/react";

// The editor brings Tiptap and ProseMirror: load it only on these screens, not on the public site.
const RichTextEditor = lazy(() =>
  import("@portfolio/ui/components/rich-text-editor").then((module) => ({ default: module.RichTextEditor })),
);

/** The writing area: the subject (in the visual mode the editor places it under its toolbar) and the body in the chosen mode. */
export function PostEditorDocument({
  mode,
  onModeChange,
  subject,
  subjectField,
  body,
  bodyError,
  onBodyChange,
}: {
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  subject: string;
  /** The title and phone labels, rendered where the mode puts them. */
  subjectField: ReactNode;
  body: string;
  bodyError?: string;
  onBodyChange: (next: string) => void;
}) {
  const t = useT();
  return (
    <section aria-label={t("editor.documentAria")} className="flex min-w-0 flex-none flex-col lg:flex-1 lg:overflow-y-auto">
      {/* The subject is part of the post in every mode; in the visual mode the editor places it under its toolbar. */}
      {mode === "visual" ? null : subjectField}
      <SectionBoundary label="o editor">
      <Suspense fallback={<>{mode === "visual" ? subjectField : null}<p className="text-dim px-5 py-6 text-sm">{t("editor.loadingEditor")}</p></>}>
        <RichTextEditor
          design
          mode={mode}
          onModeChange={onModeChange}
          hideModeSwitch
          id="body"
          label={t("editor.postText")}
          value={body}
          invalid={Boolean(bodyError)}
          describedBy={bodyError ? "body-error" : undefined}
          onValueChange={onBodyChange}
          beforeContent={mode === "visual" ? subjectField : undefined}
          renderPreview={(markdown) => (
            <>
              <h1 className="font-display m-0 mb-3 text-[28px] font-extrabold">{subject || t("editor.untitled")}</h1>
              <div className="text-dim mb-5 text-xs">Leonardo Sarmento · {t("reader.to")}</div>
              <MarkdownBody variant="inbox">{markdown}</MarkdownBody>
            </>
          )}
        />
      </Suspense>
      </SectionBoundary>
      {bodyError ? <p id="body-error" role="alert" className="text-destructive mx-auto w-full max-w-[660px] px-5 pb-6 text-sm">{bodyError}</p> : null}
    </section>
  );
}
