import { contactInput } from "@portfolio/api/schemas/message";
import type { ContactInput } from "@portfolio/api/schemas/message";
import { Button } from "@portfolio/ui/components/button";
import { Input } from "@portfolio/ui/components/input";
import { Label } from "@portfolio/ui/components/label";
import { Textarea } from "@portfolio/ui/components/textarea";
import { toast } from "@portfolio/ui/components/toast";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";
import { useState } from "react";

import { useTRPC } from "@/utils/trpc";

type FieldName = "name" | "email" | "subject" | "body";

const fields: Array<{ name: FieldName; label: string; type?: string; autoComplete?: string }> = [
  { name: "name", label: "Seu nome", autoComplete: "name" },
  { name: "email", label: "Seu e-mail", type: "email", autoComplete: "email" },
  { name: "subject", label: "Assunto" },
];

/** Only the rate limit has a message worth showing; anything else gets a generic text in Portuguese. */
function errorMessage(error: unknown) {
  if (error instanceof TRPCClientError && error.data?.code === "TOO_MANY_REQUESTS") {
    return error.message;
  }
  return "Não foi possível enviar agora. Tente de novo em instantes.";
}

/** "Nova mensagem": public contact form. The error never clears what the person typed. */
export function ContactForm() {
  const trpc = useTRPC();
  const [sent, setSent] = useState(false);
  const send = useMutation(trpc.contact.send.mutationOptions());

  const defaultValues: ContactInput = { name: "", email: "", subject: "", body: "", website: "" };
  const form = useForm({
    defaultValues,
    validators: { onSubmit: contactInput },
    onSubmit: async ({ value }) => {
      try {
        await send.mutateAsync(value);
        setSent(true);
      } catch (error) {
        toast.error(errorMessage(error));
      }
    },
  });

  if (sent) {
    return (
      <section
        aria-live="polite"
        className="mx-auto mt-10 w-full max-w-xl self-start rounded-xl border p-8 text-center"
      >
        <h1 className="text-2xl font-semibold">Mensagem enviada</h1>
        <p className="mt-2 text-muted-foreground">
          Obrigado! Respondo no e-mail que você informou.
        </p>
        <Button
          className="mt-6"
          variant="outline"
          onClick={() => {
            form.reset();
            setSent(false);
          }}
        >
          Enviar outra mensagem
        </Button>
      </section>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
      className="mx-auto mt-10 w-full max-w-xl space-y-4 p-6"
    >
      <h1 className="text-2xl font-semibold">Nova mensagem</h1>
      <p className="text-sm text-muted-foreground">
        Sem criar conta. Todos os campos são obrigatórios.
      </p>

      {fields.map(({ name, label, type, autoComplete }) => (
        <form.Field key={name} name={name}>
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>{label}</Label>
              <Input
                id={field.name}
                name={field.name}
                type={type}
                autoComplete={autoComplete}
                value={field.state.value}
                aria-invalid={field.state.meta.errors.length > 0}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
              {field.state.meta.errors.map((error) => (
                <p key={error?.message} className="text-sm text-red-500">
                  {error?.message}
                </p>
              ))}
            </div>
          )}
        </form.Field>
      ))}

      <form.Field name="body">
        {(field) => (
          <div className="space-y-2">
            <Label htmlFor={field.name}>Mensagem</Label>
            <Textarea
              id={field.name}
              name={field.name}
              rows={7}
              value={field.state.value}
              aria-invalid={field.state.meta.errors.length > 0}
              onBlur={field.handleBlur}
              onChange={(event) => field.handleChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault();
                  void form.handleSubmit();
                }
              }}
            />
            {field.state.meta.errors.map((error) => (
              <p key={error?.message} className="text-sm text-red-500">
                {error?.message}
              </p>
            ))}
          </div>
        )}
      </form.Field>

      {/* Honeypot: invisible to people and to screen readers; bots fill it. */}
      <form.Field name="website">
        {(field) => (
          <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label htmlFor="website">Não preencha este campo</label>
            <input
              id="website"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={field.state.value ?? ""}
              onChange={(event) => field.handleChange(event.target.value)}
            />
          </div>
        )}
      </form.Field>

      <form.Subscribe
        selector={(state) => ({ canSubmit: state.canSubmit, isSubmitting: state.isSubmitting })}
      >
        {({ canSubmit, isSubmitting }) => (
          <Button
            type="submit"
            className="w-full"
            disabled={!canSubmit || isSubmitting}
            data-agent-confirm="Envia esta mensagem ao autor do site"
          >
            {isSubmitting ? "Enviando..." : "Enviar (Ctrl+Enter)"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
