import { fld } from "@/components/posts/post-editor-styles";
import type { PostForm } from "@/lib/use-post-form";

/** The address field in the side panel. Changing the address of a published post warns that its links break. */
export function PostEditorSlugField({
  form,
  changed,
  error,
}: {
  form: PostForm;
  /** The post is published and the address differs from the one it went out with. */
  changed: boolean;
  error?: string;
}) {
  return (
    <div>
      <div className="relative">
        <form.fields.AppField name="slug" listeners={{ onChange: () => form.onSlugChange() }}>
          {(f) => (
            <f.TextField
              label="Endereço (slug)"
              error={error}
              className={`gap-0 [&_label]:mb-1.5 [&_label]:block [&_label]:text-xs [&_label]:font-medium [&_input]:${fld.replaceAll(" ", " [&_input]:")} [&_input]:pl-[3.6rem]`}
            />
          )}
        </form.fields.AppField>
        <span aria-hidden="true" className="text-dim pointer-events-none absolute top-[37px] left-2.5 -translate-y-1/2 text-[13px]">/posts/</span>
      </div>
      {changed ? <p className="pt-1 text-xs text-amber-500">Mudar o endereço de um post publicado quebra os links já compartilhados: eles passam a dar 404.</p> : null}
    </div>
  );
}
