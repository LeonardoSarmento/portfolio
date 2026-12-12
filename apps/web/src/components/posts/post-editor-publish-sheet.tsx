import { BottomSheet } from "@/components/ui/bottom-sheet";

/** The phone's confirmation before a first publish: shows the address the post will have. */
export function PostEditorPublishSheet({
  open,
  slug,
  busy,
  onClose,
  onPublish,
}: {
  open: boolean;
  slug: string;
  busy: boolean;
  onClose: () => void;
  onPublish: () => void;
}) {
  return (
    <BottomSheet open={open} onClose={onClose} label="Publicar agora?">
      <h2 className="font-display m-0 mb-2 text-xl font-extrabold">Publicar agora?</h2>
      <p className="text-dim m-0 mb-5 leading-relaxed">O post fica visível para todos em /posts/{slug.trim() || "…"}.</p>
      <div className="flex flex-col gap-3">
        <button
          type="button"
          disabled={busy}
          data-agent-confirm="Publica o post no site para qualquer visitante"
          onClick={() => { onClose(); void onPublish(); }}
          className="bg-cta h-[52px] rounded-xl text-base font-semibold text-white active:scale-[0.97] disabled:opacity-50"
        >Publicar</button>
        <button type="button" onClick={onClose} className="border-line-3 h-[52px] rounded-xl border text-base active:scale-[0.97]">Continuar editando</button>
      </div>
    </BottomSheet>
  );
}
