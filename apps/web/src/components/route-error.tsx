import { Link, useRouter } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { TRPCClientError } from "@trpc/client";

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

/**
 * The author's screens: a signed-in account that is not the author's, or a session that ended, is
 * told so, instead of the generic "could not load". Anything else falls through to the generic one.
 */
export function AuthorRouteError(props: ErrorComponentProps) {
  const code = props.error instanceof TRPCClientError ? props.error.data?.code : undefined;
  if (code === "FORBIDDEN") {
    return (
      <div className="p-6">
        <h1 className="font-heading text-xl font-semibold">Área do autor</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Esta área é só para o autor do site. Você entrou com uma conta que não é a dele.
        </p>
        <Link to="/posts" search={{}} className="mt-4 inline-block text-sm underline">
          Voltar ao início
        </Link>
      </div>
    );
  }
  if (code === "UNAUTHORIZED") {
    return (
      <div className="p-6">
        <h1 className="font-heading text-xl font-semibold">Sua sessão terminou</h1>
        <p className="text-muted-foreground mt-2 text-sm">Entre de novo para continuar.</p>
        <Link to="/login" className="mt-4 inline-block text-sm underline">
          Entrar
        </Link>
      </div>
    );
  }
  return <RouteError {...props} />;
}
