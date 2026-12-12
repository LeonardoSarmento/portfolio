// @vitest-environment jsdom
import { RouterProvider, createMemoryHistory, createRootRoute, createRouter } from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { SectionBoundary } from "./section-boundary";

function Boom(): never {
  throw new Error("boom");
}

function mount(children: React.ReactNode) {
  const root = createRootRoute({ component: () => <>{children}</> });
  const router = createRouter({ routeTree: root, history: createMemoryHistory({ initialEntries: ["/"] }) });
  return render(<RouterProvider router={router} />);
}

afterEach(cleanup);

describe("SectionBoundary", () => {
  it("keeps the rest of the page when one piece throws, and says which piece", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mount(
      <>
        <p>o resto da página</p>
        <SectionBoundary label="o gráfico">
          <Boom />
        </SectionBoundary>
      </>,
    );
    expect(await screen.findByText("o resto da página")).toBeTruthy();
    expect(await screen.findByText("Não foi possível mostrar o gráfico agora.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeTruthy();
    log.mockRestore();
  });

  it("leaves nothing behind when it is silent, and still keeps the page", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mount(
      <>
        <p>página inteira</p>
        <SectionBoundary silent>
          <Boom />
        </SectionBoundary>
      </>,
    );
    expect(await screen.findByText("página inteira")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    log.mockRestore();
  });
});
