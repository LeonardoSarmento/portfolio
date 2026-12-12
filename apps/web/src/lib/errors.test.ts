import { CancelledError } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";
import { describe, expect, it } from "vite-plus/test";

import { ForbiddenError, describeError, isCancelled } from "./errors";

const trpc = (code: string, httpStatus: number) =>
  TRPCClientError.from({ error: { message: "x", code: -32603, data: { code, httpStatus } } } as never);

describe("describeError", () => {
  it("sorts a refused permission and an ended session", () => {
    expect(describeError(new ForbiddenError())).toMatchObject({ kind: "forbidden", status: 403 });
    expect(describeError(trpc("FORBIDDEN", 403))).toMatchObject({ kind: "forbidden", status: 403 });
    expect(describeError(trpc("UNAUTHORIZED", 401))).toMatchObject({ kind: "unauthorized", status: 401 });
  });

  it("sorts a server failure by its status and a dropped connection by its message", () => {
    expect(describeError(trpc("INTERNAL_SERVER_ERROR", 500))).toMatchObject({ kind: "server", status: 500 });
    expect(describeError(new TypeError("Failed to fetch"))).toMatchObject({ kind: "network" });
    expect(describeError(new TypeError("NetworkError when attempting to fetch resource."))).toMatchObject({ kind: "network" });
  });

  it("keeps the cause in `message` and calls anything else unknown", () => {
    expect(describeError(new Error("boom"))).toEqual({ kind: "unknown", message: "boom" });
    expect(describeError("texto solto")).toEqual({ kind: "unknown", message: "texto solto" });
  });
});

describe("isCancelled", () => {
  it("is true for a replaced navigation and false for a real failure", () => {
    expect(isCancelled(new CancelledError())).toBe(true);
    const abort = new Error("aborted");
    abort.name = "AbortError";
    expect(isCancelled(abort)).toBe(true);
    expect(isCancelled(new Error("boom"))).toBe(false);
  });
});
