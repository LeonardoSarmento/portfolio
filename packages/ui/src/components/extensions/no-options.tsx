import { WarningCircleIcon } from "@phosphor-icons/react";

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "../empty";

/** The empty state of a list of choices. */
export function NoOptions({ description, title }: { description?: string; title?: string }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <WarningCircleIcon />
        </EmptyMedia>
        <EmptyTitle>{title ?? "Nenhuma opção encontrada"}</EmptyTitle>
        <EmptyDescription>{description ?? "Não foi possível encontrar nenhuma opção de escolha."}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
