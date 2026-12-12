import { Button } from "@portfolio/ui/components/button";
import { useState } from "react";

/** Delete at the foot of the side panel: a link that asks for a second click before the post is removed. Shown only for a saved post. */
export function PostEditorDelete({ busy, onDelete }: { busy: boolean; onDelete: () => void }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="border-line mt-auto border-t pt-3.5">
      {confirming ? (
        <div className="flex gap-2">
          <Button type="button" variant="destructive" disabled={busy} data-agent-confirm="Exclui o post definitivamente" onClick={() => void onDelete()} className="h-9 flex-1 rounded-lg text-[13px]">Confirmar exclusão</Button>
          <Button type="button" variant="ghost" onClick={() => setConfirming(false)} className="border-line-3 h-9 rounded-lg border px-3 text-[13px]">Cancelar</Button>
        </div>
      ) : (
        <Button type="button" variant="ghost" onClick={() => setConfirming(true)} className="text-dim h-auto px-0 text-[13px] hover:bg-transparent hover:underline">Excluir post</Button>
      )}
    </div>
  );
}
