import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createAgent } from "@ui-sdk/react/agent";
import * as React from "react";
import { describe, expect, it, vi } from "vite-plus/test";

import { DatePicker, DatePickerHint, DatePickerInput, DatePickerTrigger } from "./date-picker";
import {
  FileInput,
  FileInputDropzone,
  FileInputItem,
  FileInputList,
  FileInputTrigger,
} from "./file-input";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "./number-input";
import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "./password-input";
import { Rating } from "./rating";

function Quantity({ onChange }: { onChange: (value: number | null) => void }) {
  return (
    <NumberInput defaultValue={1} min={0} max={3} onValueChange={(value) => onChange(value)}>
      <NumberInputGroup>
        <NumberInputDecrement />
        <NumberInputControl aria-label="Quantidade" />
        <NumberInputIncrement />
      </NumberInputGroup>
    </NumberInput>
  );
}

function Attachments({ onChange }: { onChange: (files: Array<File> | null) => void }) {
  return (
    <FileInput
      name="anexos"
      multiple
      accept={["image/*", ".pdf"]}
      onValueChange={(files) => onChange(files)}
    >
      <FileInputDropzone>
        <p>Arraste arquivos aqui</p>
        <FileInputTrigger />
      </FileInputDropzone>
      <FileInputList aria-label="Arquivos">
        <FileInputItem />
      </FileInputList>
    </FileInput>
  );
}

describe("PasswordInput", () => {
  it("shows and hides the text with the toggle, and the toggle is named for what it does", async () => {
    const user = userEvent.setup();
    render(
      <PasswordInput>
        <PasswordInputControl aria-label="Senha" />
        <PasswordInputToggle />
      </PasswordInput>,
    );
    const control = screen.getByLabelText("Senha") as HTMLInputElement;
    expect(control.type).toBe("password");
    await user.type(control, "segredo-123");
    await user.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(control.type).toBe("text");
    expect(control.value).toBe("segredo-123");
    await user.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(control.type).toBe("password");
  });

  it("never submits the form when the toggle is pressed", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <PasswordInput>
          <PasswordInputControl aria-label="Senha" />
          <PasswordInputToggle />
        </PasswordInput>
      </form>,
    );
    await user.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("NumberInput", () => {
  it("steps within its bounds with the two buttons", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Quantity onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Aumentar" }));
    await user.click(screen.getByRole("button", { name: "Aumentar" }));
    await user.click(screen.getByRole("button", { name: "Aumentar" }));
    expect(onChange.mock.calls.at(-1)?.[0]).toBe(3);
    expect((screen.getByLabelText("Quantidade") as HTMLInputElement).value).toBe("3");
    await user.click(screen.getByRole("button", { name: "Diminuir" }));
    expect(onChange.mock.calls.at(-1)?.[0]).toBe(2);
  });

  it("reports an empty field as null, never as 0", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Quantity onChange={onChange} />);
    const control = screen.getByLabelText("Quantidade");
    await user.clear(control);
    await user.tab();
    expect(onChange.mock.calls.at(-1)?.[0]).toBeNull();
  });
});

describe("Rating", () => {
  it("is a radio group of stars that reports the chosen score", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Rating aria-label="Nota" max={5} onValueChange={(value) => onChange(value)} />);
    const stars = screen.getAllByRole("radio");
    expect(stars).toHaveLength(5);
    await user.click(stars[3] as HTMLElement);
    expect(onChange.mock.calls.at(-1)?.[0]).toBe(4);
  });
});

describe("FileInput", () => {
  it("lists the chosen files with their size, and removes one", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(<Attachments onChange={onChange} />);
    const input = container.querySelector("input[type=file]") as HTMLInputElement;
    // The real input is visually hidden and takes no pointer events; the browser fires `change` on it.
    fireEvent.change(input, {
      target: { files: [new File(["conteúdo"], "relatorio.pdf", { type: "application/pdf" })] },
    });
    expect(await screen.findByText("relatorio.pdf")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Remover relatorio.pdf" }));
    await waitFor(() => expect(screen.queryByText("relatorio.pdf")).toBeNull());
  });

  it("keeps out a file of a type that was not accepted", async () => {
    const onChange = vi.fn();
    const { container } = render(<Attachments onChange={onChange} />);
    const input = container.querySelector("input[type=file]") as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(["x"], "programa.exe", { type: "application/x-msdownload" })] },
    });
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 50);
    });
    expect(screen.queryByText("programa.exe")).toBeNull();
  });
});

describe("DatePicker", () => {
  it("commits a typed date as an ISO string", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DatePicker onValueChange={(value) => onChange(value)}>
        <DatePickerInput aria-label="Data" />
        <DatePickerTrigger />
        <DatePickerHint />
      </DatePicker>,
    );
    // ISO is read the same in every locale; the order of day and month typed freehand is the locale's.
    await user.type(screen.getByLabelText("Data"), "2026-10-16{Enter}");
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(onChange.mock.calls.at(-1)?.[0]).toBe("2026-10-16");
  });

  it("refuses an invalid date and leaves the previous value", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DatePicker defaultValue="2026-10-16" onValueChange={(value) => onChange(value)}>
        <DatePickerInput aria-label="Data" />
        <DatePickerTrigger />
      </DatePicker>,
    );
    const input = screen.getByLabelText("Data");
    await user.clear(input);
    await user.type(input, "31/02/2026{Enter}");
    expect(onChange).not.toHaveBeenCalledWith("2026-02-31");
    expect(input.getAttribute("aria-invalid")).toBe("true");
  });
});

describe("agents", () => {
  it("every control is found by name and can be given a value", async () => {
    const agent = createAgent();
    const password = vi.fn();
    const quantity = vi.fn();
    const score = vi.fn();
    const date = vi.fn();
    render(
      <div>
        <PasswordInput onValueChange={(value) => password(value)}>
          <PasswordInputControl aria-label="Senha" />
          <PasswordInputToggle />
        </PasswordInput>
        <NumberInput defaultValue={1} onValueChange={(value) => quantity(value)}>
          <NumberInputGroup>
            <NumberInputDecrement />
            <NumberInputControl aria-label="Quantidade" />
            <NumberInputIncrement />
          </NumberInputGroup>
        </NumberInput>
        <Rating aria-label="Nota" max={5} onValueChange={(value) => score(value)} />
        <DatePicker onValueChange={(value) => date(value)}>
          <DatePickerInput aria-label="Data" />
          <DatePickerTrigger />
        </DatePicker>
      </div>,
    );

    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && entry.component !== "more");
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    const labels = new Set(entries.map((entry) => entry.label));
    for (const label of ["Senha", "Quantidade", "Nota", "Data"]) {
      expect(labels.has(label), `${label} is missing from the snapshot`).toBe(true);
    }

    const result = await agent.act({
      steps: [
        { ref: "Senha", action: "setValue", args: ["uma-senha-longa-1"] },
        { ref: "Quantidade", action: "setValue", args: [7] },
        { ref: "Nota", action: "setValue", args: [4] },
        { ref: "Data", action: "setValue", args: ["2026-10-16"] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(password.mock.calls.at(-1)?.[0]).toBe("uma-senha-longa-1");
    expect(quantity.mock.calls.at(-1)?.[0]).toBe(7);
    expect(score.mock.calls.at(-1)?.[0]).toBe(4);
    expect(date.mock.calls.at(-1)?.[0]).toBe("2026-10-16");
  });
});
