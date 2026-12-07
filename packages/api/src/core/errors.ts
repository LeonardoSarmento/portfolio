import { ZodError } from "zod";

const INTERNAL_MESSAGE = "Internal server error";

type Shape = { message: string; data: { code: string; stack?: string } };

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
  const { data, ...rest } = shape;
  const { stack: _stack, ...dataWithoutStack } = data;
  return {
    ...rest,
    message: isInternal ? INTERNAL_MESSAGE : shape.message,
    data: { ...dataWithoutStack, stack: undefined, zodError },
  };
}
