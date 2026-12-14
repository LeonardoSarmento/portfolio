import type { ErrorComponentProps } from "@tanstack/react-router";

import { ErrorPage } from "@/components/structure/error-page";

/** The default error of every route: one page for every failure (see components/structure). */
export function RouteError({ error, reset }: ErrorComponentProps) {
  return <ErrorPage error={error} reset={reset} />;
}

/** The author's screens: the same page; a refused permission or an ended session get theirs from the same classification. */
export const AuthorRouteError = RouteError;
