import { contactInput } from "@portfolio/api/schemas/message";
import type { ContactInput } from "@portfolio/api/schemas/message";
import { toast } from "@portfolio/ui/components/toast";
import { useAppForm } from "@portfolio/form/public";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { TRPCClientError } from "@trpc/client";
import { useId, useState } from "react";

import { BotAvatar } from "@/components/bot-avatar";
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
const field =
  "w-full border-0 border-b border-line bg-transparent py-2.5 text-sm text-foreground outline-none placeholder:text-faint focus:border-b-signal";

/**
 * Design 05: "Nova mensagem", a compose window docked at the bottom right over the inbox, public and
 * without an account. The error never clears what the person typed.
 */
export function ContactForm() {
  const trpc = useTRPC();
  const [sent, setSent] = useState(false);
  const [from, setFrom] = useState("");
  const [failed, setFailed] = useState(false);
  const send = useMutation(trpc.contact.send.mutationOptions());
  const ids = { to: useId(), from: useId(), subject: useId(), body: useId() };

  const defaultValues: ContactInput = { name: "", email: "", subject: "", body: "", website: "" };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: contactInput },
    onSubmit: async ({ value }) => {
      try {
        setFailed(false);
        await send.mutateAsync(value);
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
        aria-label="Nova mensagem"
        className="contact-window bg-card border-line-2 font-ui fixed right-0 bottom-0 z-50 w-full border border-b-0 shadow-[0_-8px_40px_rgba(0,0,0,0.5)] md:right-12 md:w-[560px] md:rounded-t-[14px]"
      >
        <header className="border-line flex items-center border-b px-[18px] py-3">
          <h2 className="font-display m-0 flex-1 text-[15px] font-extrabold">Nova mensagem</h2>
          <button type="button" onClick={copyEmail} className="border-line-3 text-soft mr-2.5 h-7 rounded-[7px] border bg-transparent px-2.5 text-xs active:scale-[0.97]">Copiar e-mail</button>
          <Link to="/" search={{}} className="text-dim text-xs">Esc para fechar</Link>
        </header>

        {sent ? (
          <div aria-live="polite" className="px-[18px] py-14 text-center">
            <div className="mb-3 flex justify-center"><BotAvatar size={84} state="done" /></div>
            <h3 className="font-display m-0 mb-1.5 text-lg font-extrabold">Mensagem enviada</h3>
            <p className="text-dim m-0 mb-5">Respondo por e-mail em até [PRAZO]. Enquanto isso, que tal ler um post?</p>
            <button
              type="button"
              onClick={() => {
                form.reset();
                setFrom("");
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
              <input id={ids.to} className={field} value="Leonardo Sarmento" readOnly />
            </div>

            <form.AppField name="name">
              {(nameField) => (
                <form.AppField name="email">
                  {(emailField) => {
                    const errors = [...nameField.state.meta.errors, ...emailField.state.meta.errors] as Array<{ message?: string } | undefined>;
                    return (
                      <>
                        <div className="flex items-center gap-3">
                          <label htmlFor={ids.from} className={rowLabel}>De</label>
                          <input
                            id={ids.from}
                            className={field}
                            value={from}
                            placeholder="Seu nome e e-mail"
                            autoComplete="name email"
                            aria-invalid={errors.length > 0}
                            onChange={(event) => {
                              setFrom(event.target.value);
                              const parsed = splitFrom(event.target.value);
                              nameField.handleChange(parsed.name);
                              emailField.handleChange(parsed.email);
                            }}
                          />
                        </div>
                        {errors.length > 0 ? (
                          <p role="alert" className="text-destructive ml-[60px] pt-1 text-xs">{errors[0]?.message}</p>
                        ) : (
                          <div className="text-faint ml-[60px] pt-1 pb-0.5 text-xs">Só para eu poder responder — não entra em nenhuma lista.</div>
                        )}
                      </>
                    );
                  }}
                </form.AppField>
              )}
            </form.AppField>

            <form.AppField name="subject">
              {(f) => (
                <>
                  <div className="flex items-center gap-3">
                    <label htmlFor={ids.subject} className={rowLabel}>Assunto</label>
                    <input id={ids.subject} className={field} value={f.state.value} placeholder="Sobre o que você quer falar?" aria-invalid={f.state.meta.errors.length > 0} onChange={(e) => f.handleChange(e.target.value)} onBlur={f.handleBlur} />
                  </div>
                  {f.state.meta.errors.length > 0 ? <p role="alert" className="text-destructive ml-[60px] pt-1 text-xs">{(f.state.meta.errors[0] as { message?: string } | undefined)?.message}</p> : null}
                </>
              )}
            </form.AppField>

            <form.AppField name="body">
              {(f) => (
                <>
                  <label htmlFor={ids.body} className="sr-only">Mensagem</label>
                  <textarea
                    id={ids.body}
                    rows={9}
                    value={f.state.value}
                    placeholder="Escreva sua mensagem (aceita markdown)"
                    aria-invalid={f.state.meta.errors.length > 0}
                    onChange={(e) => f.handleChange(e.target.value)}
                    onBlur={f.handleBlur}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                        e.preventDefault();
                        void form.handleSubmit();
                      }
                    }}
                    className={`${field} mt-1.5 resize-none leading-relaxed`}
                  />
                  {f.state.meta.errors.length > 0 ? <p role="alert" className="text-destructive pt-1 text-xs">{(f.state.meta.errors[0] as { message?: string } | undefined)?.message}</p> : null}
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
