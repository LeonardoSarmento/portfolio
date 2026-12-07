import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createAgent } from "@ui-sdk/react/agent";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";
import { describe, expect, it, vi } from "vite-plus/test";

import { DynamicForm } from "./dynamic-form";
import type { FieldConfig } from "./dynamic-form";
import { useAppForm } from "./form";

const schema = z.object({
  name: z.string().min(2, "Informe seu nome."),
  phone: z.string().regex(/^\(\d{2}\) \d{4,5}-\d{4}$/, "Telefone incompleto."),
  plan: z.string().min(1, "Escolha um plano."),
});

const fields: Array<FieldConfig> = [
  { name: "name", type: "text", label: "Nome" },
  { name: "phone", type: "text", label: "Telefone", mask: "phone" },
  {
    name: "plan",
    type: "select",
    label: "Plano",
    options: [
      { value: "free", label: "Gratuito" },
      { value: "pro", label: "Pro" },
    ],
  },
];

function Demo({ onSubmit }: { onSubmit: (value: unknown) => void }) {
  const form = useAppForm({
    defaultValues: { name: "", phone: "", plan: "" },
    validators: { onSubmit: schema },
    onSubmit: ({ value }) => onSubmit(value),
  });
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <DynamicForm form={form} fields={fields} />
      <form.AppForm>
        <form.SubmitButton>Salvar</form.SubmitButton>
      </form.AppForm>
    </form>
  );
}

describe("DynamicForm over TanStack Form", () => {
  it("shows each field's own error after a submit, and submits nothing", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Demo onSubmit={onSubmit} />);
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText("Informe seu nome.")).toBeTruthy();
    expect(screen.getByText("Telefone incompleto.")).toBeTruthy();
    expect(screen.getByText("Escolha um plano.")).toBeTruthy();
    expect(screen.getByLabelText("Nome").getAttribute("aria-invalid")).toBe("true");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("applies the mask while typing and submits the typed values", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Demo onSubmit={onSubmit} />);
    await user.type(screen.getByLabelText("Nome"), "Ana");
    await user.type(screen.getByLabelText("Telefone"), "27999887766");
    expect((screen.getByLabelText("Telefone") as HTMLInputElement).value).toBe("(27) 99988-7766");
    // The popup of a select does not open in jsdom; the agent bridge picks the option the way a person would.
    const picked = await createAgent().act({
      steps: [{ ref: "Plano", action: "setValue", args: ["pro"] }],
    });
    expect(picked.ok, picked.error?.message).toBe(true);
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit).toHaveBeenCalledWith({ name: "Ana", phone: "(27) 99988-7766", plan: "pro" });
  });

  it("is operable by an agent: every field has a name and takes a value", async () => {
    const agent = createAgent();
    const onSubmit = vi.fn();
    render(<Demo onSubmit={onSubmit} />);
    const labels = agent
      .snapshot()
      .filter((entry) => !entry.offPage)
      .map((entry) => entry.label);
    for (const label of ["Nome", "Telefone", "Plano", "Salvar"]) {
      expect(labels, `${label} is not visible to an agent`).toContain(label);
    }
    const result = await agent.act({
      steps: [
        { ref: "Nome", action: "setValue", args: ["Ana"] },
        { ref: "Telefone", action: "setValue", args: ["27999887766"] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect((screen.getByLabelText("Telefone") as HTMLInputElement).value).toBe("(27) 99988-7766");
  });
});

describe("public entry", () => {
  it("does not import the controls a public page never shows", () => {
    const source = readFileSync(resolve(process.cwd(), "src/public-form.ts"), "utf8");
    const imports = [...source.matchAll(/from "(\.\/[^"]+)"/g)].map((match) => match[1]);
    expect(imports).toContain("./fields/text-field");
    for (const heavy of [
      "date-field",
      "file-field",
      "rating-field",
      "number-field",
      "radio-field",
    ]) {
      expect(imports.join(" "), `${heavy} would be downloaded by a visitor`).not.toContain(heavy);
    }
  });

  it("does not export the whole-form registry", () => {
    const source = readFileSync(resolve(process.cwd(), "src/public.ts"), "utf8");
    expect(source).not.toContain("dynamic-form");
  });
});

function Adapters({ onSubmit }: { onSubmit: (value: unknown) => void }) {
  const form = useAppForm({
    defaultValues: {
      secret: "",
      file: [] as Array<File>,
      stars: null as number | null,
      agree: false,
      news: false,
    },
    validators: {
      onSubmit: z.object({
        secret: z.string().min(8, "Senha curta."),
        file: z.array(z.instanceof(File)).min(1, "Anexe um arquivo."),
        stars: z.number({ message: "Dê uma nota." }),
        agree: z.literal(true, { message: "Aceite os termos." }),
        news: z.boolean(),
      }),
    },
    onSubmit: ({ value }) => onSubmit(value),
  });
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="secret">
        {(field) => <field.PasswordField label="Senha" description="Pelo menos 8." />}
      </form.AppField>
      <form.AppField name="file">{(field) => <field.FileField label="Anexo" />}</form.AppField>
      <form.AppField name="stars">{(field) => <field.RatingField label="Nota" />}</form.AppField>
      <form.AppField name="agree">
        {(field) => <field.CheckboxField label="Aceito" description="Os termos." />}
      </form.AppField>
      <form.AppField name="news">
        {(field) => <field.SwitchField label="Novidades" />}
      </form.AppField>
      <form.AppForm>
        <form.SubmitButton>Salvar</form.SubmitButton>
      </form.AppForm>
    </form>
  );
}

describe("field adapters", () => {
  it("every label reaches its control, and an error is tied to the control it describes", async () => {
    const user = userEvent.setup();
    render(<Adapters onSubmit={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    await screen.findByText("Senha curta.");

    const secret = screen.getByLabelText("Senha", { selector: "input" });
    expect(secret.getAttribute("aria-invalid")).toBe("true");
    const described = (secret.getAttribute("aria-describedby") ?? "").split(" ");
    expect(described).toContain("secret-description");
    expect(described).toContain("secret-error");
    expect(document.getElementById("secret-error")?.textContent).toBe("Senha curta.");

    const toggle = screen.getByRole("button", { name: "Mostrar senha" });
    expect(document.getElementById(toggle.getAttribute("aria-controls") ?? "")).toBe(secret);

    expect(screen.getByLabelText("Anexo")).toBeTruthy();
    expect(screen.getByRole("radiogroup", { name: "Nota" }).getAttribute("aria-invalid")).toBe(
      "true",
    );
    expect(screen.getByLabelText("Aceito").getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByLabelText("Aceito").getAttribute("aria-describedby")).toContain(
      "agree-description",
    );
  });
});

describe("field configuration types", () => {
  it("rejects a select with no options and a mask on a textarea", () => {
    // @ts-expect-error a select needs its options
    const noOptions: FieldConfig = { name: "plan", type: "select" };
    // @ts-expect-error a mask only belongs to a text field
    const wrongMask: FieldConfig = { name: "bio", type: "textarea", mask: "cpf" };
    expect([noOptions.type, wrongMask.type]).toEqual(["select", "textarea"]);
  });
});
