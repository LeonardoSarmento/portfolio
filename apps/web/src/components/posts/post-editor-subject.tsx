import { Input } from "@portfolio/ui/components/input";

import type { LabelFieldModel, PostForm } from "@/lib/use-post-form";
import { LABEL_COLORS } from "@/lib/mock";
import { useT } from "@/i18n/react";

/** The title field, and on a phone the labels under it as dots and words (board 29). Shared by the visual and the other modes. */
export function PostEditorSubject({
  form,
  error,
  labels,
}: {
  form: PostForm;
  error?: string;
  labels: LabelFieldModel;
}) {
  const t = useT();
  return (
    <div className="mx-auto w-full max-w-[660px] px-5 pt-4 md:px-0 md:pt-9">
      <form.fields.AppField name="subject" listeners={{ onChange: ({ value }) => form.onSubjectChange(value) }}>
        {(f) => (
          <f.TextField
            label={t("editor.subject")}
            hideLabel
            error={error}
            placeholder={t("editor.subjectPlaceholder")}
            className="gap-0 [&_input]:font-display [&_input]:border-line [&_input]:placeholder:text-faint [&_input]:h-auto! [&_input]:w-full [&_input]:rounded-none! [&_input]:border-0! [&_input]:border-b! [&_input]:bg-transparent! [&_input]:px-0! [&_input]:pt-0! [&_input]:pb-4! [&_input]:text-[26px]! [&_input]:leading-tight [&_input]:font-extrabold [&_input]:text-foreground [&_input]:shadow-none! [&_input]:ring-0! md:[&_input]:text-[34px]! [&_[data-slot=field-error]]:pt-1 [&_[data-slot=field-error]]:text-sm"
          />
        )}
      </form.fields.AppField>
      {/* Phone: the labels sit under the title as dots and words (board 29); the desktop has the field in the side panel. */}
      <div className="flex flex-wrap items-center gap-x-3.5 pt-3 text-xs text-dim md:hidden">
        {labels.list.map((l, i) => (
          <span key={l} className="inline-flex items-center gap-1.5">
            <i aria-hidden="true" className="size-1.5 flex-none rounded-full" style={{ background: LABEL_COLORS[i % LABEL_COLORS.length] }} />{l}
            <button type="button" aria-label={t("editor.removeLabel", l)} onClick={() => labels.onRemove(l)} className="-mr-1 flex size-6 items-center justify-center text-dim">×</button>
          </span>
        ))}
        <Input
          id="labels-phone"
          name="labels-phone"
          aria-label={t("editor.addLabel")}
          value={labels.draft}
          placeholder="+ label"
          enterKeyHint="done"
          onValueChange={labels.onValue}
          onKeyDown={labels.onKey}
          onBlur={labels.onCommit}
          className="placeholder:text-signal-soft h-11 w-24 rounded-none border-0 bg-transparent p-0 text-base shadow-none ring-0 outline-none focus-visible:ring-0 dark:bg-transparent md:text-base"
        />
      </div>
    </div>
  );
}
