import { z } from "zod";
import type { ZodError } from "zod";
import { describe, expect, it } from "vite-plus/test";

import { formatError } from "./errors";

const shape = (code: string, message: string) => ({
  message,
  code: -32_603,
  data: { code, httpStatus: 500, stack: "STACK" },
});

describe("formatError", () => {
  it("hides the message and stack of internal errors", () => {
    const result = formatError({
      shape: shape("INTERNAL_SERVER_ERROR", "secret db password"),
      error: { code: "INTERNAL_SERVER_ERROR" },
    });
    expect(result.message).toBe("Internal server error");
    expect(result.data.stack).toBeUndefined();
  });

  it("keeps messages of expected errors and flattens Zod errors by field", () => {
    const parsed = z.object({ email: z.email() }).safeParse({ email: "x" });
    const cause = parsed.error as ZodError;
    const result = formatError({
      shape: shape("BAD_REQUEST", "validation"),
      error: { code: "BAD_REQUEST", cause },
    });
    expect(result.message).toBe("validation");
    expect(result.data.zodError?.fieldErrors).toHaveProperty("email");
  });
});
