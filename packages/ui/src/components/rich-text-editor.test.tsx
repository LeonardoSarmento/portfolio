import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createAgent } from "@ui-sdk/react/agent";
import { checkPattern } from "@ui-sdk/core/testing";
import * as React from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import { RichTextEditor } from "./rich-text-editor";
import type { RichTextChange } from "./rich-text-editor";

const LOSSY = "Texto\n\n<!-- um comentário que o modo visual não guarda -->\n\nFim";

/** A host that owns the text, as the post form does. */
function Host({
  initial,
  onChange,
}: {
  initial: string;
  onChange?: (value: string, details: RichTextChange) => void;
}) {
  const [value, setValue] = React.useState(initial);
  return (
    <RichTextEditor
      value={value}
      onValueChange={(next, details) => {
        setValue(next);
        onChange?.(next, details);
      }}
      renderPreview={(markdown) => <pre data-testid="rendered">{markdown}</pre>}
    />
  );
}

const textbox = () => screen.getByRole("textbox", { name: "Texto do post" });
const markdownBox = () => screen.getByRole("textbox", { name: "Texto em Markdown" }) as HTMLTextAreaElement;

describe("opening a text", () => {
  it("opens a text it can give back in the visual mode, without changing it", async () => {
    const onChange = vi.fn();
    render(<Host initial={"## Título\n\nUm parágrafo com **negrito**."} onChange={onChange} />);
    await waitFor(() => expect(textbox().textContent).toContain("Um parágrafo com negrito."));
    expect(screen.getByRole("button", { name: "Visual" }).getAttribute("aria-pressed")).toBe("true");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("opens a text it would change in the Markdown mode, byte for byte, and says why", () => {
    const onChange = vi.fn();
    render(<Host initial={LOSSY} onChange={onChange} />);
    expect(markdownBox().value).toBe(LOSSY);
    expect(screen.getByRole("status").textContent).toContain("não preserva");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("refuses to switch a lossy text to the visual mode and leaves it untouched", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Host initial={LOSSY} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Visual" }));
    expect(screen.queryByRole("textbox", { name: "Texto do post" })).toBeNull();
    expect(markdownBox().value).toBe(LOSSY);
    expect(screen.getByRole("status").textContent).toContain("Continue em Markdown");
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("editing", () => {
  it("writes Markdown back when the toolbar changes the text", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Host initial={"Um item"} onChange={onChange} />);
    await waitFor(() => expect(textbox().textContent).toContain("Um item"));
    await user.click(screen.getByRole("button", { name: "Lista numerada" }));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const [markdown, details] = onChange.mock.calls.at(-1) as [string, RichTextChange];
    expect(markdown).toMatch(/^1\. Um item/);
    expect(details).toMatchObject({ source: "user", reason: "visual-edit" });
  });

  it("follows the formatting under the cursor with aria-pressed", async () => {
    const user = userEvent.setup();
    render(<Host initial={"Texto"} />);
    await waitFor(() => expect(textbox().textContent).toContain("Texto"));
    const bold = screen.getByRole("button", { name: "Negrito" });
    expect(bold.getAttribute("aria-pressed")).toBe("false");
    await user.click(bold);
    await waitFor(() => expect(bold.getAttribute("aria-pressed")).toBe("true"));
  });

  it("keeps the Markdown mode in step with the text and the preview", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Host initial={LOSSY} onChange={onChange} />);
    await user.clear(markdownBox());
    await user.type(markdownBox(), "novo");
    expect(markdownBox().value).toBe("novo");
    expect(screen.getByTestId("rendered").textContent).toBe("novo");
    expect(onChange.mock.calls.at(-1)?.[1]).toMatchObject({ source: "user", reason: "markdown-edit" });
  });

  it("never rewrites the text when only the mode changes", async () => {
    // `*` bullets are written back as `-`: a switch that re-saved the text would change it.
    const original = "* um\n* dois";
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Host initial={original} onChange={onChange} />);
    await waitFor(() => expect(textbox().textContent).toContain("um"));
    await user.click(screen.getByRole("button", { name: "Markdown" }));
    expect(markdownBox().value).toBe(original);
    await user.click(screen.getByRole("button", { name: "Visual" }));
    await waitFor(() => expect(textbox().textContent).toContain("dois"));
    await user.click(screen.getByRole("button", { name: "Markdown" }));
    expect(markdownBox().value).toBe(original);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("does not let Undo take back what was typed in the Markdown mode", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Host initial={"Primeiro"} onChange={onChange} />);
    await waitFor(() => expect(textbox().textContent).toContain("Primeiro"));
    await user.click(screen.getByRole("button", { name: "Markdown" }));
    await user.clear(markdownBox());
    await user.type(markdownBox(), "Segundo");
    await user.click(screen.getByRole("button", { name: "Visual" }));
    await waitFor(() => expect(textbox().textContent).toContain("Segundo"));
    const undo = screen.getByRole("button", { name: "Desfazer" });
    expect(undo.hasAttribute("disabled") || undo.getAttribute("aria-disabled") === "true").toBe(true);
    const emitted = onChange.mock.calls.length;
    await user.click(undo);
    expect(onChange.mock.calls.length).toBe(emitted);
    await user.click(screen.getByRole("button", { name: "Markdown" }));
    expect(markdownBox().value).toBe("Segundo");
  });

  it("brings a visual edit into the Markdown mode", async () => {
    const user = userEvent.setup();
    render(<Host initial={"Um item"} />);
    await waitFor(() => expect(textbox().textContent).toContain("Um item"));
    await user.click(screen.getByRole("button", { name: "Lista com marcadores" }));
    await user.click(screen.getByRole("button", { name: "Markdown" }));
    await waitFor(() => expect(markdownBox().value).toMatch(/^- Um item/));
  });
});

describe("a11y and keyboard", () => {
  it("is a ui-sdk toolbar by the book", async () => {
    render(<Host initial={"Texto"} />);
    await waitFor(() => expect(textbox()).toBeTruthy());
    await checkPattern(screen.getByRole("toolbar", { name: "Formatação do texto" }), "toolbar");
  });

  it("is one tab stop, and Space on Bold presses it", async () => {
    const user = userEvent.setup();
    render(<Host initial={"Texto"} />);
    await waitFor(() => expect(textbox()).toBeTruthy());
    const bold = screen.getByRole("button", { name: "Negrito" });
    bold.focus();
    await user.keyboard(" ");
    await waitFor(() => expect(bold.getAttribute("aria-pressed")).toBe("true"));
  });

  it("names the writing area, and every icon-only control", async () => {
    render(<Host initial={"Texto"} />);
    await waitFor(() => expect(textbox().getAttribute("aria-multiline")).toBe("true"));
    for (const name of ["Desfazer", "Refazer", "Negrito", "Itálico", "Tachado", "Código em linha", "Lista com marcadores", "Lista numerada", "Link", "Inserir tabela"]) {
      expect(screen.getByRole("button", { name }), name).toBeTruthy();
    }
    expect(screen.getByRole("combobox", { name: "Tipo de bloco" })).toBeTruthy();
  });

  it("refuses an unsafe link address, and asks for a selection before linking", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Host initial={"Texto"} onChange={onChange} />);
    await waitFor(() => expect(textbox()).toBeTruthy());
    await user.click(screen.getByRole("button", { name: "Link" }));
    const field = await screen.findByLabelText("Endereço do link");
    await user.type(field, "javascript:alert(1)");
    await user.click(screen.getByText("Aplicar link"));
    // The popover content is not in jsdom's accessibility tree (showPopover is a stub), so by text.
    expect(await screen.findByText(/Use um endereço que comece com https:\/\//)).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();

    // jsdom cannot focus into a popover that was never really shown, so the value is set directly.
    fireEvent.input(screen.getByLabelText("Endereço do link"), { target: { value: "https://exemplo.com" } });
    await user.click(screen.getByText("Aplicar link"));
    expect(await screen.findByText("Selecione o texto que vira o link.")).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("links the selected text to a safe address", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Host initial={"Texto"} onChange={onChange} />);
    await waitFor(() => expect(textbox().textContent).toContain("Texto"));
    // ProseMirror reads the DOM selection only while the editor has focus.
    textbox().focus();
    const paragraph = textbox().querySelector("p") as HTMLElement;
    const range = document.createRange();
    range.selectNodeContents(paragraph);
    const selection = window.getSelection() as Selection;
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new Event("selectionchange"));

    await user.click(screen.getByRole("button", { name: "Link" }));
    fireEvent.input(await screen.findByLabelText("Endereço do link"), { target: { value: "https://exemplo.com" } });
    await user.click(screen.getByText("Aplicar link"));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.calls.at(-1)?.[0]).toBe("[Texto](https://exemplo.com)");
  });
});

describe("agents", () => {
  it("lists every control by name and lets an agent switch modes and write the text", async () => {
    const agent = createAgent();
    const onChange = vi.fn();
    render(<Host initial={"Texto"} onChange={onChange} />);
    await waitFor(() => expect(textbox()).toBeTruthy());

    const entries = agent.snapshot().filter((entry) => !entry.offPage && entry.component !== "more");
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    const labels = entries.map((entry) => entry.label);
    for (const label of ["Negrito", "Itálico", "Tachado", "Código em linha", "Lista com marcadores", "Lista numerada", "Tipo de bloco", "Link", "Formatação do texto", "Modo de edição"]) {
      expect(labels, `${label} is missing from the snapshot`).toContain(label);
    }

    // A toggle is pressed by name; a plain toolbar button is pressed through the toolbar, by its text.
    const bulleted = await agent.act({ steps: [{ ref: "Lista numerada", action: "setPressed", args: [true] }] });
    expect(bulleted.ok, bulleted.error?.message).toBe(true);
    await waitFor(() => expect(onChange.mock.calls.at(-1)?.[0]).toMatch(/^1\. Texto/));
    const table = await agent.act({ steps: [{ ref: "Formatação do texto", action: "press", args: ["Inserir tabela"] }] });
    expect(table.ok, table.error?.message).toBe(true);
    await waitFor(() => expect(onChange.mock.calls.at(-1)?.[0]).toContain("| --- |"));

    const switched = await agent.act({ steps: [{ ref: "Markdown", action: "setPressed", args: [true] }] });
    expect(switched.ok, switched.error?.message).toBe(true);
    await waitFor(() => expect(markdownBox()).toBeTruthy());

    const written = await agent.act({
      steps: [{ ref: "Texto em Markdown", action: "setValue", args: ["# Escrito por um agente\n\nCom **ênfase**."] }],
    });
    expect(written.ok, written.error?.message).toBe(true);
    expect(markdownBox().value).toBe("# Escrito por um agente\n\nCom **ênfase**.");
    expect(onChange.mock.calls.at(-1)?.[0]).toBe("# Escrito por um agente\n\nCom **ênfase**.");
    // The host can tell an agent's change from a person's (and, here, refuse it).
    expect(onChange.mock.calls.at(-1)?.[1]).toMatchObject({ source: "agent", reason: "markdown-edit" });
    expect(typeof onChange.mock.calls.at(-1)?.[1].cancel).toBe("function");
  });
});
