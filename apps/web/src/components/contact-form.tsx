import { contactFormInput } from "@portfolio/api/schemas/message";
import type { ContactFormInput } from "@portfolio/api/schemas/message";
import { toast } from "@portfolio/ui/components/toast";
import { useAppForm } from "@portfolio/form/public";
import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { TRPCClientError } from "@trpc/client";
import { useId, useState } from "react";

import { BotAvatar } from "@/components/bot-avatar";
import { PathIcon } from "@/components/path-icon";
import { clearQueue, enqueueMessage, useQueuedMessage } from "@/lib/contact-queue";
import { SendErrorBanner } from "@/components/states";
import { useTRPC } from "@/utils/trpc";

/** Only the rate limit has a message worth showing; anything else gets a generic text in Portuguese. */
function errorMessage(error: unknown) {
  if (error instanceof TRPCClientError && error.data?.code === "TOO_MANY_REQUESTS") {
    return error.message;
  }
  return "Não foi possível enviar agora. Tente de novo em instantes.";
}

const EMAIL = /[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+/;

/** The design has one "De" field ("Seu nome e e-mail"); the API wants a name and an e-mail. */
function splitFrom(text: string) {
  const email = EMAIL.exec(text)?.[0] ?? "";
  const name = text.replace(email, "").replaceAll(/[<>]/g, "").trim() || email.split("@")[0] || "";
  return { name, email };
}

/** Where the "Copiar e-mail" button points: the author's address is configuration, not shown here. */
const MAX_BODY = 4000;

const rowLabel = "w-12 flex-none text-[13px] text-dim";
const plainField =
  "w-full border-0 border-b border-line bg-transparent text-sm text-foreground outline-none placeholder:text-faint focus:border-b-signal";
// The design's fields: a line under the text, green on focus. The shared controls carry their own
// frame, so it is stripped from the wrapper.
const underline =
  "[&_input]:h-auto! [&_input]:rounded-none! [&_input]:border-0! [&_input]:border-b! [&_input]:border-line! [&_input]:bg-transparent! [&_input]:px-0! [&_input]:py-2.5! [&_input]:text-sm! [&_input]:shadow-none! [&_input]:ring-0! [&_input:focus]:border-b-signal! [&_textarea]:min-h-[220px]! [&_textarea]:resize-none! [&_textarea]:rounded-none! [&_textarea]:border-0! [&_textarea]:border-b! [&_textarea]:border-line! [&_textarea]:bg-transparent! [&_textarea]:px-0! [&_textarea]:py-2.5! [&_textarea]:text-sm! [&_textarea]:leading-relaxed! [&_textarea]:shadow-none! [&_textarea]:ring-0! [&_textarea:focus]:border-b-signal!";

/**
 * Design 05: "Nova mensagem", a compose window docked at the bottom right over the inbox, public and
 * without an account. The error never clears what the person typed.
 */
export function ContactForm() {
  const trpc = useTRPC();
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);
  const send = useMutation(trpc.contact.send.mutationOptions());
  const navigate = useNavigate();
  const queued = useQueuedMessage();
  // Esc closes the window: with focus inside it here, outside it through the inbox's own Esc key.
  const close = () => void navigate({ to: "/", search: {} });
  const ids = { to: useId() };

  // `from` is the single "De" field of the design; name and e-mail are derived from it.
  const defaultValues: ContactFormInput = { name: "", email: "", subject: "", body: "", website: "", from: "" };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: contactFormInput },
    onSubmit: async ({ value }) => {
      try {
        setFailed(false);
        const { from: _from, ...message } = value;
        // No connection: keep the message and send it when the page is back online (board 52).
        if (!navigator.onLine) {
          enqueueMessage(message);
          // The text now lives in the queue; the form is cleared so it does not offer a second send.
          form.reset();
          return;
        }
        await send.mutateAsync(message);
        setSent(true);
      } catch (error) {
        setFailed(true);
        toast.error(errorMessage(error));
      }
    },
  });

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText("contato@leosarmento.com");
      toast.success("E-mail copiado");
    } catch {
      toast.error("Não foi possível copiar o e-mail");
    }
  };

  return (
    <>
      <div aria-hidden="true" className="contact-scrim fixed inset-0 z-40 bg-black/55" />
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Nova mensagem"
        onKeyDown={(event) => {
          if (event.key === "Escape") {close();}
        }}
        className="contact-window bg-card border-line-2 font-ui fixed right-0 bottom-0 z-50 w-full border border-b-0 shadow-[0_-8px_40px_rgba(0,0,0,0.5)] md:right-12 md:w-[560px] md:rounded-t-[14px]"
      >
        <header className="border-line flex items-center border-b px-[18px] py-3">
          <h2 className="font-display m-0 flex-1 text-[15px] font-extrabold">Nova mensagem</h2>
          <button type="button" onClick={copyEmail} className="border-line-3 text-soft mr-2.5 h-7 rounded-[7px] border bg-transparent px-2.5 text-xs active:scale-[0.97]">Copiar e-mail</button>
          <Link to="/" search={{}} className="text-dim text-xs">Esc para fechar</Link>
        </header>

        {queued ? (
          <div aria-live="polite" className="flex flex-col items-center gap-4 px-6 py-10 text-center">
            <BotAvatar size={112} state="waiting" />
            <h3 className="font-display m-0 text-[28px] leading-tight font-extrabold">Na fila para enviar</h3>
            <p className="text-dim m-0 max-w-[300px] text-[15px] leading-relaxed">Sem conexão agora. Mandamos a mensagem assim que voltar, com o site aberto.</p>
            <div className="border-warn-line bg-warn-bg flex w-full flex-col gap-1.5 rounded-[14px] border px-4 py-3.5 text-left">
              <div className="text-warn-soft flex items-center gap-2 text-xs font-semibold">
                <PathIcon d="M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2" size={14} strokeWidth={2.4} />Aguardando conexão · 1 na fila
              </div>
              <div className="truncate font-semibold">{queued.subject}</div>
            </div>
            <div className="mt-1.5 flex w-full flex-col gap-2.5">
              <Link to="/" search={{}} className="bg-cta flex h-[52px] items-center justify-center rounded-[10px] text-base font-semibold text-white active:scale-[0.97]">Voltar à caixa de entrada</Link>
              <button type="button" onClick={clearQueue} className="border-line-3 text-foreground h-[52px] rounded-[10px] border bg-transparent text-base active:scale-[0.97]">Cancelar envio</button>
            </div>
          </div>
        ) : sent ? (
          <div aria-live="polite" className="px-[18px] py-14 text-center">
            <div className="mb-3 flex justify-center"><BotAvatar size={84} state="done" /></div>
            <h3 className="font-display m-0 mb-1.5 text-lg font-extrabold">Mensagem enviada</h3>
            <p className="text-dim m-0 mb-5">Respondo por e-mail em até [PRAZO]. Enquanto isso, que tal ler um post?</p>
            <button
              type="button"
              onClick={() => {
                form.reset();
                setSent(false);
              }}
              className="border-line-3 text-foreground h-9 rounded-lg border bg-transparent px-4 active:scale-[0.97]"
            >
              Escrever outra
            </button>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void form.handleSubmit();
            }}
            className="px-[18px] pt-1.5 pb-[18px]"
          >
            {failed ? <div className="pt-3"><SendErrorBanner /></div> : null}
            <div className="flex items-center gap-3">
              <label htmlFor={ids.to} className={rowLabel}>Para</label>
              <input id={ids.to} className={`${plainField} py-2.5`} value="Leonardo Sarmento" readOnly />
            </div>

            {/* The design has one "De" field; name and e-mail are kept in step with it. They are registered
                (so the schema's errors have a field to land on) but have no control of their own. */}
            <form.Field name="name">{() => null}</form.Field>
            <form.Field name="email">{() => null}</form.Field>
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className={rowLabel}>De</span>
              <form.AppField
                name="from"
                listeners={{
                  onChange: ({ value }) => {
                    const parsed = splitFrom(value ?? "");
                    form.setFieldValue("name", parsed.name);
                    form.setFieldValue("email", parsed.email);
                  },
                }}
              >
                {(f) => <f.TextField label="De" hideLabel hideError className={`${underline} flex-1`} placeholder="Seu nome e e-mail" autoComplete="name email" />}
              </form.AppField>
            </div>
            <form.Subscribe selector={(state) => [...(state.fieldMeta.name?.errors ?? []), ...(state.fieldMeta.email?.errors ?? [])] as Array<{ message?: string } | undefined>}>
              {(errors) =>
                errors.length > 0 ? (
                  <div role="alert" className="text-destructive ml-[60px] pt-1 text-xs">
                    {[...new Set(errors.map((e) => e?.message))].map((m) => <p key={m} className="m-0">{m}</p>)}
                  </div>
                ) : (
                  <div className="text-faint ml-[60px] pt-1 pb-0.5 text-xs">Só para eu poder responder — não entra em nenhuma lista.</div>
                )
              }
            </form.Subscribe>

            <div className="flex items-center gap-3">
              <span aria-hidden="true" className={rowLabel}>Assunto</span>
              <form.AppField name="subject">
                {(f) => <f.TextField label="Assunto" hideLabel className={`${underline} flex-1`} placeholder="Sobre o que você quer falar?" />}
              </form.AppField>
            </div>

            <form.AppField name="body">
              {(f) => (
                <>
                  <f.TextareaField label="Mensagem" hideLabel className={`${underline} mt-1.5`} rows={9} placeholder="Escreva sua mensagem (aceita markdown)" onModEnter={() => void form.handleSubmit()} />
                  <div className="text-faint mt-2 flex gap-2 text-xs">
                    <span className="flex-1">Aceita Markdown · respondo em até [PRAZO]</span>
                    <span className="tabular-nums">{f.state.value.length} / {MAX_BODY}</span>
                  </div>
                </>
              )}
            </form.AppField>

            {/* Honeypot: invisible to people and to screen readers; bots fill it. */}
            <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <form.AppField name="website">
                {(f) => <f.TextField label="Não preencha este campo" autoComplete="off" tabIndex={-1} hideError />}
              </form.AppField>
            </div>

            <div className="mt-4 flex items-center gap-2.5">
              <form.AppForm>
                <form.SubmitButton data-agent-confirm="Envia esta mensagem ao autor do site" className="bg-cta h-10 rounded-lg px-5 text-sm font-semibold text-white hover:bg-cta/90">
                  Enviar
                </form.SubmitButton>
              </form.AppForm>
              <span className="text-dim text-xs">
                <kbd className="border-line-3 rounded-sm border px-1.5 py-px">Ctrl</kbd> + <kbd className="border-line-3 rounded-sm border px-1.5 py-px">Enter</kbd>
              </span>
            </div>
          </form>
        )}
      </section>
    </>
  );
}
