import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_auth/mensagens/")({
  // The list is in the layout; on a wide screen this is the empty reading column.
  component: () => <p className="text-faint m-auto px-6 text-center text-sm">Escolha uma mensagem para ler.</p>,
});
