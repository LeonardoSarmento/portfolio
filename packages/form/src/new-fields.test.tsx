import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vite-plus/test";

import { DynamicForm } from "./dynamic-form";
import type { FieldConfig } from "./dynamic-form";
import { useAppForm } from "./form";

function Demo({ fields, defaults, onSubmit }: { fields: Array<FieldConfig>; defaults: Record<string, unknown>; onSubmit?: (value: unknown) => void }) {
  const form = useAppForm({ defaultValues: defaults, onSubmit: ({ value }) => onSubmit?.(value) });
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <DynamicForm form={form} fields={fields} />
      <button type="submit">Enviar</button>
    </form>
  );
}

describe("link field", () => {
  const fields: Array<FieldConfig> = [{ name: "site", type: "link", label: "Site" }];

  it("shows the link to open only once the value is an address", async () => {
    const user = userEvent.setup();
    render(<Demo fields={fields} defaults={{ site: "" }} />);
    expect(screen.queryByRole("link", { name: "Abrir" })).toBeNull();
    await user.type(screen.getByLabelText("Site"), "https://example.com/a");
    const open = await screen.findByRole("link", { name: "Abrir" });
    expect(open.getAttribute("href")).toBe("https://example.com/a");
    expect(open.getAttribute("rel")).toBe("noopener noreferrer");
    expect(open.getAttribute("target")).toBe("_blank");
  });

  it("points an e-mail at mailto:, and never links javascript:", async () => {
    const user = userEvent.setup();
    render(<Demo fields={[{ name: "mail", type: "link", kind: "email", label: "E-mail" }]} defaults={{ mail: "" }} />);
    await user.type(screen.getByLabelText("E-mail"), "ana@example.com");
    expect((await screen.findByRole("link", { name: "Abrir" })).getAttribute("href")).toBe("mailto:ana@example.com");
    await user.clear(screen.getByLabelText("E-mail"));
    await user.type(screen.getByLabelText("E-mail"), "javascript:alert(1)");
    await waitFor(() => expect(screen.queryByRole("link", { name: "Abrir" })).toBeNull());
  });
});

describe("code field", () => {
  it("edits the text and submits it as typed", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Demo fields={[{ name: "json", type: "code", label: "Definição", language: "json", title: "JSON" }]} defaults={{ json: "" }} onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText("Definição"), '{{ "a": 1 }');
    expect(screen.getByText("JSON")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ json: '{ "a": 1 }' }));
  });
});

describe("color field", () => {
  it("flags text that is not #rrggbb and accepts a valid one", async () => {
    const user = userEvent.setup();
    render(<Demo fields={[{ name: "cor", type: "color", label: "Cor" }]} defaults={{ cor: "" }} />);
    await user.type(screen.getByLabelText("Cor"), "azul");
    expect(await screen.findByText("Use o formato #rrggbb")).toBeTruthy();
    await user.clear(screen.getByLabelText("Cor"));
    await user.type(screen.getByLabelText("Cor"), "#112233");
    await waitFor(() => expect(screen.queryByText("Use o formato #rrggbb")).toBeNull());
  });
});
