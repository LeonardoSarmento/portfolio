import { Input } from "@portfolio/ui/components/input";
import { Label } from "@portfolio/ui/components/label";

import { fld, lbl } from "@/components/posts/post-editor-styles";

/** The address field in the side panel. Changing the address of a published post warns that its links break. */
export function PostEditorSlugField({
  value,
  changed,
  error,
  onChange,
}: {
  value: string;
  /** The post is published and the address differs from the one it went out with. */
  changed: boolean;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <Label htmlFor="slug" className={lbl}>Endereço (slug)</Label>
      <div className="relative">
        <span aria-hidden="true" className="text-dim pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[13px]">/posts/</span>
        <Input
          id="slug"
          name="slug"
          value={value}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "slug-error" : undefined}
          onChange={(event) => onChange(event.target.value)}
          className={`${fld} pl-[3.6rem]`}
        />
      </div>
      {changed ? <p className="pt-1 text-xs text-amber-500">Mudar o endereço de um post publicado quebra os links já compartilhados: eles passam a dar 404.</p> : null}
      {error ? <p id="slug-error" role="alert" className="text-destructive pt-1 text-xs">{error}</p> : null}
    </div>
  );
}
