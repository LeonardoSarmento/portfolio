import { ZodError } from "zod";

const INTERNAL_MESSAGE = "Internal server error";

type Shape = { message: string; data: { code: string } };

/**
 * RPC9 / ADR 0027: no stack and no internal message leave the server;
 * validation errors reach the client flattened by field.
 */
export function formatError<S extends Shape>({
  shape,
  error,
}: {
  shape: S;
  error: { code: string; cause?: unknown };
}) {
  const isInternal = shape.data.code === "INTERNAL_SERVER_ERROR";
  const zodError =
    error.code === "BAD_REQUEST" && error.cause instanceof ZodError ? error.cause.flatten() : null;
  return {
    ...shape,
    message: isInternal ? INTERNAL_MESSAGE : shape.message,
    data: { ...shape.data, stack: undefined, zodError },
  };
}
