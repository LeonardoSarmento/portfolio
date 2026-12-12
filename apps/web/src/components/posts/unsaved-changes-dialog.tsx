import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";

/** "Sair sem salvar?": shown when a navigation would drop unsaved changes of the post. */
export function UnsavedChangesDialog({
  open,
  onOpenChange,
  onStay,
  onLeave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Stays on the editor ("Continuar editando"). */
  onStay: () => void;
  /** Leaves and drops the changes ("Sair sem salvar"). */
  onLeave: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogBackdrop />
      <AlertDialogContent className="fixed top-1/2 left-1/2 w-80 -translate-x-1/2 -translate-y-1/2 space-y-3 rounded-md border bg-popover p-4 text-sm shadow-md">
        <AlertDialogTitle className="font-semibold">Sair sem salvar?</AlertDialogTitle>
        <AlertDialogDescription>
          Há alterações que ainda não foram salvas. Se você sair agora, elas serão perdidas.
        </AlertDialogDescription>
        <div className="flex justify-end gap-2">
          <AlertDialogClose className="rounded-md border px-3 py-1" onClick={onStay}>
            Continuar editando
          </AlertDialogClose>
          <AlertDialogClose
            value="confirm"
            className="rounded-md bg-destructive/10 px-3 py-1 text-destructive"
            data-agent-confirm="Descarta as alterações não salvas deste post"
            onClick={onLeave}
          >
            Sair sem salvar
          </AlertDialogClose>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
