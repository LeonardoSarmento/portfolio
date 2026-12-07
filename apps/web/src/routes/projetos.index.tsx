import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/projetos/")({
  component: () => <p className="text-muted-foreground">Selecione um projeto para ler.</p>,
});
