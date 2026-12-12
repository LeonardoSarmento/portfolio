import { CancelledError } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";

/** Thrown by a route's `beforeLoad` or `loader` when the person is signed in but may not open the screen. */
export class ForbiddenError extends Error {
  constructor(message = "Sem permissão para abrir esta página.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export type ErrorKind = "forbidden" | "unauthorized" | "network" | "server" | "unknown";

export type ErrorInfo = {
  kind: ErrorKind;
  /** The HTTP status when the error carries one. */
  status?: number;
  /** What the cause was, for the logs and the technical details: never shown as the page's text. */
  message: string;
};

const NETWORK = /failed to fetch|networkerror|load failed|network request failed|fetch failed/i;

/** A navigation that was replaced by another one: nothing to report, the next screen is on its way. */
export function isCancelled(error: unknown): boolean {
  return error instanceof CancelledError || (error instanceof Error && error.name === "AbortError");
}

/** Sorts any thrown value into what the screens say about it. The server's own text is not used as the page's text. */
export function describeError(error: unknown): ErrorInfo {
  const message = error instanceof Error ? error.message : String(error);
  if (error instanceof ForbiddenError) {
    return { kind: "forbidden", status: 403, message };
  }
  if (error instanceof TRPCClientError) {
    const code = (error.data as { code?: string; httpStatus?: number } | undefined)?.code;
    const status = (error.data as { httpStatus?: number } | undefined)?.httpStatus;
    if (code === "FORBIDDEN") {return { kind: "forbidden", status: 403, message };}
    if (code === "UNAUTHORIZED") {return { kind: "unauthorized", status: 401, message };}
    if (status !== undefined && status >= 500) {return { kind: "server", status, message };}
    if (error.cause instanceof TypeError && NETWORK.test(error.cause.message)) {return { kind: "network", message };}
    if (status === undefined && NETWORK.test(message)) {return { kind: "network", message };}
    return { kind: "server", status, message };
  }
  if (error instanceof TypeError && NETWORK.test(message)) {
    return { kind: "network", message };
  }
  return { kind: "unknown", message };
}
