import { useRouter } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";

/** Fixed text on purpose: the cause (server down, bad response) is for the logs, not the page. */
export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="p-6">
      <h1 className="font-heading text-xl font-semibold">Não foi possível carregar</h1>
      <p className="text-muted-foreground mt-2 text-sm">
        O servidor não respondeu como esperado. Tente de novo em instantes.
      </p>
      <button
        type="button"
        className="bg-primary text-primary-foreground mt-4 rounded-md px-3 py-1.5 text-sm font-medium"
        onClick={() => {
          reset();
          void router.invalidate();
        }}
      >
        Tentar de novo
      </button>
    </div>
  );
}
