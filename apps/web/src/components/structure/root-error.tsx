import { ErrorPage } from "@/components/structure/error-page";

/**
 * The error of the root route. The document shell (styles, scripts) is still there, the application's frame
 * (sidebar, top bar) is not: it is what failed or what the failure replaced, so the page stands on its own.
 */
export function RootErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  return (
    <main className="font-ui bg-background text-foreground flex min-h-svh flex-col">
      <ErrorPage error={error} reset={reset} />
    </main>
  );
}
