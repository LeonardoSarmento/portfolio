import { contactInput } from "@portfolio/api/schemas/message";
import type { ContactInput } from "@portfolio/api/schemas/message";
import { Button } from "@portfolio/ui/components/button";
import { toast } from "@portfolio/ui/components/toast";
import { useAppForm } from "@portfolio/form/public";
import { useMutation } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";
import { useState } from "react";

import { useTRPC } from "@/utils/trpc";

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
  const form = useAppForm({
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
      className="mx-auto mt-10 flex w-full max-w-xl flex-col gap-4 p-6"
    >
      <h1 className="text-2xl font-semibold">Nova mensagem</h1>
      <p className="text-sm text-muted-foreground">
        Sem criar conta. Todos os campos são obrigatórios.
      </p>

      <form.AppField name="name">
        {(field) => <field.TextField label="Seu nome" autoComplete="name" />}
      </form.AppField>
      <form.AppField name="email">
        {(field) => <field.TextField label="Seu e-mail" type="email" autoComplete="email" />}
      </form.AppField>
      <form.AppField name="subject">{(field) => <field.TextField label="Assunto" />}</form.AppField>
      <form.AppField name="body">
        {(field) => (
          <field.TextareaField
            label="Mensagem"
            rows={7}
            onModEnter={() => void form.handleSubmit()}
          />
        )}
      </form.AppField>

      {/* Honeypot: invisible to people and to screen readers; bots fill it. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <form.AppField name="website">
          {(field) => (
            <field.TextField
              label="Não preencha este campo"
              autoComplete="off"
              tabIndex={-1}
              hideError
            />
          )}
        </form.AppField>
      </div>

      <form.AppForm>
        <form.SubmitButton
          className="w-full"
          data-agent-confirm="Envia esta mensagem ao autor do site"
        >
          Enviar (Ctrl+Enter)
        </form.SubmitButton>
      </form.AppForm>
    </form>
  );
}
