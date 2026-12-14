import { Input } from "@portfolio/ui/components/input";
import { Label } from "@portfolio/ui/components/label";

import { fld, lbl } from "@/components/posts/post-editor-styles";
import type { LabelFieldModel } from "@/lib/use-post-form";
import { useT } from "@/i18n/react";

/** The labels field in the side panel: the chips, and a box where the next one is typed. A click anywhere in the box focuses the input. */
export function PostEditorLabelsField({ labels }: { labels: LabelFieldModel }) {
  const t = useT();
  return (
    <div>
      <Label htmlFor="labels" className={lbl}>{t("editor.labelsField")}</Label>
      <div
        className={`${fld} flex cursor-text flex-wrap items-center gap-1.5 focus-within:border-signal`}
        onClick={(event) => (event.currentTarget.querySelector("input") as HTMLInputElement | null)?.focus()}
      >
        {labels.chips.map((l) => (
          <span key={l} className="border-line-3 text-soft inline-flex items-center gap-1.5 rounded-full border py-0.5 pr-1 pl-2.5 text-xs">
            {l}
            <button type="button" aria-label={t("editor.removeLabel", l)} onClick={() => labels.onRemove(l)} className="text-dim hover:text-foreground flex size-4 items-center justify-center rounded-full">×</button>
          </span>
        ))}
        <Input
          id="labels"
          name="labels"
          aria-invalid={Boolean(labels.error)}
          value={labels.draft}
          placeholder={labels.chips.length === 0 ? t("postTools.files.labelsExample") : ""}
          aria-describedby={labels.error ? "labels-error" : undefined}
          onValueChange={labels.onValue}
          onKeyDown={labels.onKey}
          onBlur={labels.onCommit}
          className="placeholder:text-faint h-auto min-w-[6rem] flex-1 rounded-none border-0 bg-transparent p-0 text-[13px] shadow-none ring-0 outline-none focus-visible:ring-0 dark:bg-transparent md:text-[13px]"
        />
      </div>
      {labels.error ? <p id="labels-error" role="alert" className="text-destructive pt-1 text-xs">{labels.error}</p> : null}
    </div>
  );
}
