import { contactFormInput } from "@portfolio/api/schemas/message";
import type { ContactFormInput } from "@portfolio/api/schemas/message";
import { toast } from "@portfolio/ui/components/toast";
import { useAppForm } from "@portfolio/form/public";
import { useMutation } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";
import { useEffect, useId, useRef, useState } from "react";

import { BotAvatar } from "@/components/bot-avatar";
import { PathIcon } from "@/components/path-icon";
import { clearQueue, enqueueMessage, useQueuedMessage } from "@/lib/contact-queue";
import { closeContact, useContactSheet } from "@/lib/contact-sheet";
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

/** The window's size on a desktop, kept between visits. Docked at the bottom right, it grows up and to the left. */
const SIZE_KEY = "contact-size";
const SIZE_MIN = { w: 420, h: 400 };
type Size = { w: number; h: number };

function clampSize(size: Size): Size {
  // The window sits 48 px from the right edge (md:right-12) and keeps 16 px free around the rest.
  const maxW = Math.max(SIZE_MIN.w, window.innerWidth - 48 - 16);
  const maxH = Math.max(SIZE_MIN.h, window.innerHeight - 16);
  return { w: Math.round(Math.min(Math.max(size.w, SIZE_MIN.w), maxW)), h: Math.round(Math.min(Math.max(size.h, SIZE_MIN.h), maxH)) };
}

function readSize(): Size | null {
  try {
    const raw = JSON.parse(localStorage.getItem(SIZE_KEY) ?? "null") as Partial<Size> | null;
    return raw && typeof raw.w === "number" && typeof raw.h === "number" ? clampSize({ w: raw.w, h: raw.h }) : null;
  } catch {
    return null;
  }
}

/**
 * Design 05: "Nova mensagem", a compose window docked at the bottom right over whatever screen is open,
 * public and without an account. It is a native modal <dialog>: Esc closes it wherever the focus is,
 * and so do the X button and a click outside it. The error never clears what the person typed.
 */
export function ContactForm() {
  const trpc = useTRPC();
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);
  const send = useMutation(trpc.contact.send.mutationOptions());
  const queued = useQueuedMessage();
  const sheet = useContactSheet();
  const dialog = useRef<HTMLDialogElement>(null);
  const ids = { to: useId() };
  const [size, setSize] = useState<Size | null>(readSize);
  const resize = (next: Size | null) => {
    const value = next && clampSize(next);
    setSize(value);
    try {
      if (value) {localStorage.setItem(SIZE_KEY, JSON.stringify(value));}
      else {localStorage.removeItem(SIZE_KEY);}
    } catch {
      // the size just is not kept
    }
  };
  /** Drag the top-left corner: pulling up and to the left makes the window bigger. */
  const startResize = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = dialog.current;
    if (!el) {return;}
    event.preventDefault();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    const start = { x: event.clientX, y: event.clientY, ...(({ width, height }) => ({ w: width, h: height }))(el.getBoundingClientRect()) };
    const move = (e: PointerEvent) => resize({ w: start.w + (start.x - e.clientX), h: start.h + (start.y - e.clientY) });
    const stop = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  };
  const resizeByKey = (event: React.KeyboardEvent) => {
    const el = dialog.current;
    if (!el) {return;}
    const { width, height } = el.getBoundingClientRect();
    const step = event.shiftKey ? 96 : 24;
    const next = {
      ArrowLeft: { w: width + step, h: height },
      ArrowRight: { w: width - step, h: height },
      ArrowUp: { w: width, h: height + step },
      ArrowDown: { w: width, h: height - step },
    }[event.key];
    if (next) {
      event.preventDefault();
      resize(next);
    }
  };
  // The window must stay inside the screen when the screen shrinks.
  useEffect(() => {
    const onResize = () => setSize((current) => (current ? clampSize(current) : current));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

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

  // The store says when to show it; the dialog does the rest (focus trap, Esc, backdrop).
  useEffect(() => {
    const el = dialog.current;
    if (!el) {return;}
    if (sheet.open && !el.open) {
      el.showModal();
      if (sheet.subject && !form.getFieldValue("subject")) {form.setFieldValue("subject", sheet.subject);}
      // The person is here to write: start on the first field (not on "Copiar e-mail").
      document.getElementById("from")?.focus();
    }
    if (!sheet.open && el.open) {el.close();}
    // `form` is stable for the life of the component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet.open, sheet.subject]);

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
      <dialog
        ref={dialog}
        aria-label="Nova mensagem"
        // Only a close the person made (Esc, X, backdrop): the store already knows when it asked.
        onClose={() => {
          closeContact();
          // After a send, the next opening starts a new message.
          if (sent) {
            form.reset();
            setSent(false);
          }
        }}
        onClick={(event) => {
          if (event.target === dialog.current) {closeContact();}
        }}
        style={size ? ({ "--cw": `${size.w}px`, "--ch": `${size.h}px` } as React.CSSProperties) : undefined}
        className="contact-window bg-card border-line-2 font-ui text-foreground fixed top-auto right-0 bottom-0 left-auto m-0 max-h-[96svh] w-full max-w-none overflow-y-auto border border-b-0 p-0 shadow-[0_-8px_40px_rgba(0,0,0,0.5)] outline-none backdrop:bg-black/55 open:flex open:flex-col md:right-12 md:h-(--ch,auto) md:w-(--cw,560px) md:rounded-t-[14px]"
      >
        {/* Resize handle (desktop): drag the top-left corner, or use the arrow keys (Shift for bigger steps); double click resets. */}
        <div
          role="separator"
          tabIndex={0}
          aria-label="Redimensionar a mensagem"
          aria-orientation="vertical"
          aria-valuenow={Math.round(size?.w ?? 560)}
          aria-valuemin={SIZE_MIN.w}
          title="Arraste para redimensionar (duplo clique restaura)"
          onPointerDown={startResize}
          onKeyDown={resizeByKey}
          onDoubleClick={() => resize(null)}
          className="focus-visible:ring-signal group absolute top-0 left-0 z-10 flex size-6 cursor-nwse-resize touch-none items-start justify-start rounded-tl-[14px] outline-none focus-visible:ring-2 max-md:hidden"
        >
          <span aria-hidden="true" className="border-line-3 group-hover:border-signal group-focus-visible:border-signal mt-1.5 ml-1.5 size-2.5 border-t-2 border-l-2 transition-colors" />
        </div>
        <header className="border-line flex shrink-0 items-center border-b py-3 pr-[18px] pl-[18px] md:pl-7">
          <h2 className="font-display m-0 flex-1 text-[15px] font-extrabold">Nova mensagem</h2>
          <button type="button" onClick={copyEmail} className="border-line-3 text-soft mr-2.5 h-7 rounded-[7px] border bg-transparent px-2.5 text-xs active:scale-[0.97]">Copiar e-mail</button>
          <span aria-hidden="true" className="text-dim mr-1 text-xs max-md:hidden">Esc</span>
          <button type="button" aria-label="Fechar" onClick={closeContact} className="text-dim hover:text-foreground focus-visible:ring-signal flex size-8 items-center justify-center rounded-lg outline-none focus-visible:ring-2 active:scale-[0.97]">
            <PathIcon d="M6 6l12 12M18 6L6 18" size={16} strokeWidth={2} />
          </button>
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
              <button type="button" onClick={closeContact} className="bg-cta flex h-[52px] items-center justify-center rounded-[10px] text-base font-semibold text-white active:scale-[0.97]">Fechar e continuar navegando</button>
              <button type="button" onClick={clearQueue} className="border-line-3 text-foreground h-[52px] rounded-[10px] border bg-transparent text-base active:scale-[0.97]">Cancelar envio</button>
            </div>
          </div>
        ) : sent ? (
          <div aria-live="polite" className="px-[18px] py-14 text-center">
            <div className="mb-3 flex justify-center"><BotAvatar size={84} state="done" /></div>
            <h3 className="font-display m-0 mb-1.5 text-lg font-extrabold">Mensagem enviada</h3>
            <p className="text-dim m-0 mb-5">A resposta chega por e-mail. Enquanto isso, que tal ler um post?</p>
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
            className="flex min-h-0 flex-1 flex-col px-[18px] pt-1.5 pb-[18px]"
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
                  <f.TextareaField label="Mensagem" hideLabel className={`${underline} mt-1.5 flex min-h-40 flex-1 flex-col [&_textarea]:field-sizing-fixed! [&_textarea]:flex-1! [&_textarea]:resize-none!`} rows={9} placeholder="Escreva sua mensagem (aceita markdown)" onModEnter={() => void form.handleSubmit()} />
                  <div className="text-faint mt-2 flex gap-2 text-xs">
                    <span className="flex-1">Aceita Markdown</span>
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
      </dialog>
    </>
  );
}
