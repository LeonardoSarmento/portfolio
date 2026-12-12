import { Input } from "@portfolio/ui/components/input";
import { Label } from "@portfolio/ui/components/label";

import type { LabelFieldModel } from "@/lib/use-post-form";
import { LABEL_COLORS } from "@/lib/mock";

/** The title field, and on a phone the labels under it as dots and words (board 29). Shared by the visual and the other modes. */
export function PostEditorSubject({
  subject,
  error,
  onSubjectChange,
  labels,
}: {
  subject: string;
  error?: string;
  onSubjectChange: (value: string) => void;
  labels: LabelFieldModel;
}) {
  return (
    <div className="mx-auto w-full max-w-[660px] px-5 pt-4 md:px-0 md:pt-9">
      <Label htmlFor="subject" className="sr-only">Assunto</Label>
      <Input
        id="subject"
        name="subject"
        value={subject}
        placeholder="Assunto do e-mail"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "subject-error" : undefined}
        onChange={(event) => onSubjectChange(event.target.value)}
        className="font-display border-line placeholder:text-faint h-auto w-full rounded-none border-0 border-b bg-transparent px-0 pt-0 pb-4 text-[26px] dark:bg-transparent leading-tight font-extrabold text-foreground shadow-none ring-0 outline-none focus-visible:ring-0 md:text-[34px]"
      />
      {error ? <p id="subject-error" role="alert" className="text-destructive pt-1 text-sm">{error}</p> : null}
      {/* Phone: the labels sit under the title as dots and words (board 29); the desktop has the field in the side panel. */}
      <div className="flex flex-wrap items-center gap-x-3.5 pt-3 text-xs text-dim md:hidden">
        {labels.list.map((l, i) => (
          <span key={l} className="inline-flex items-center gap-1.5">
            <i aria-hidden="true" className="size-1.5 flex-none rounded-full" style={{ background: LABEL_COLORS[i % LABEL_COLORS.length] }} />{l}
            <button type="button" aria-label={`Remover a label ${l}`} onClick={() => labels.onRemove(l)} className="-mr-1 flex size-6 items-center justify-center text-dim">×</button>
          </span>
        ))}
        <Input
          id="labels-phone"
          name="labels-phone"
          aria-label="Adicionar label"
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
