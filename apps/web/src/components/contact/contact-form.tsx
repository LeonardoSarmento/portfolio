import { contactFormInput } from "@portfolio/api/schemas/message";
import { useT } from "@/i18n/react";
import type { ContactFormInput } from "@portfolio/api/schemas/message";
import { toast } from "@portfolio/ui/components/toast";
import { useAppForm } from "@portfolio/form/public";
import { useMutation } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";
import { useEffect, useId, useRef, useState } from "react";

import { ContactQueued } from "@/components/contact/contact-queued";
import { ContactSent } from "@/components/contact/contact-sent";
import { AuthorAvatar } from "@/components/ui/author-avatar";
import { PathIcon } from "@/components/ui/path-icon";
import { trackConversion } from "@/lib/analytics";
import { useProfile } from "@/lib/settings";
import { enqueueMessage, useQueuedMessage } from "@/lib/contact-queue";
import { closeContact, useContactSheet } from "@/lib/contact-sheet";
import { SIZE_MIN, useDockedWindowSize } from "@/lib/docked-window";
import { SendErrorBanner } from "@/components/ui/states";
import { useTRPC } from "@/utils/trpc";

/** Only the rate limit has a message worth showing; anything else gets a generic text in the page's language. */
function errorMessage(error: unknown, generic: string) {
  if (error instanceof TRPCClientError && error.data?.code === "TOO_MANY_REQUESTS") {
    return error.message;
  }
  return generic;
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

/** Quick starts: each fills the subject (the person can still change it). */
const TOPICS = ["contact.topicProposal", "contact.topicQuestion", "contact.topicCollab", "contact.topicHello"] as const;

const rowLabel = "w-12 flex-none text-[13px] text-dim";
const plainField =
  "w-full border-0 border-b border-line bg-transparent text-sm text-foreground outline-none placeholder:text-faint focus:border-b-signal";
// The design's fields: a line under the text, green on focus. The shared controls carry their own
// frame, so it is stripped from the wrapper.
const underline =
  "[&_input]:h-auto! [&_input]:rounded-none! [&_input]:border-0! [&_input]:border-b! [&_input]:border-line! [&_input]:bg-transparent! [&_input]:px-0! [&_input]:py-2.5! [&_input]:text-sm! [&_input]:shadow-none! [&_input]:ring-0! [&_input:focus]:border-b-signal! [&_textarea]:min-h-[220px]! [&_textarea]:resize-none! [&_textarea]:rounded-none! [&_textarea]:border-0! [&_textarea]:border-b! [&_textarea]:border-line! [&_textarea]:bg-transparent! [&_textarea]:px-0! [&_textarea]:py-2.5! [&_textarea]:text-sm! [&_textarea]:leading-relaxed! [&_textarea]:shadow-none! [&_textarea]:ring-0! [&_textarea:focus]:border-b-signal!";


/**
 * Design 05: "Nova mensagem", a compose window docked at the bottom right over whatever screen is open,
 * public and without an account. It is a native modal <dialog>: Esc closes it wherever the focus is,
 * and so do the X button and a click outside it. The error never clears what the person typed.
 */
export function ContactForm() {
  const t = useT();
  const profile = useProfile();
  const trpc = useTRPC();
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);
  const send = useMutation(trpc.contact.send.mutationOptions());
  const queued = useQueuedMessage();
  const sheet = useContactSheet();
  const dialog = useRef<HTMLDialogElement>(null);
  const ids = { to: useId() };
  const { size, resize, startResize, resizeByKey } = useDockedWindowSize(dialog);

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
        trackConversion("contact_sent");
        setSent(true);
      } catch (error) {
        setFailed(true);
        toast.error(errorMessage(error, t("contact.sendFailed")));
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
      toast.error(t("contact.copyEmailFailed"));
    }
  };

  return (
    <>
      <dialog
        ref={dialog}
        aria-label={t("contact.newMessage")}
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
        className="contact-window bg-card bg-[radial-gradient(70%_40%_at_100%_0%,rgba(74,222,128,0.07),transparent_70%)] border-line-2 font-ui text-foreground fixed top-auto right-0 bottom-0 left-auto m-0 max-h-[96svh] w-full max-w-none overflow-y-auto border border-b-0 p-0 shadow-[0_-8px_40px_rgba(0,0,0,0.5)] outline-none backdrop:bg-black/55 open:flex open:flex-col md:right-12 md:h-(--ch,auto) md:w-(--cw,560px) md:rounded-t-[14px]"
      >
        {/* Resize handle (desktop): drag the top-left corner, or use the arrow keys (Shift for bigger steps); double click resets. */}
        <div
          role="separator"
          tabIndex={0}
          aria-label={t("contact.resize")}
          aria-orientation="vertical"
          aria-valuenow={Math.round(size?.w ?? 560)}
          aria-valuemin={SIZE_MIN.w}
          title={t("contact.resizeHint")}
          onPointerDown={startResize}
          onKeyDown={resizeByKey}
          onDoubleClick={() => resize(null)}
          className="focus-visible:ring-signal group absolute top-0 left-0 z-10 flex size-6 cursor-nwse-resize touch-none items-start justify-start rounded-tl-[14px] outline-none focus-visible:ring-2 max-md:hidden"
        >
          <span aria-hidden="true" className="border-line-3 group-hover:border-signal group-focus-visible:border-signal mt-1.5 ml-1.5 size-2.5 border-t-2 border-l-2 transition-colors" />
        </div>
        <header className="border-line flex shrink-0 items-center gap-3 border-b py-3 pr-[18px] pl-[18px] md:pl-7">
          <span aria-hidden="true" className="border-line-2 bg-background/60 flex size-10 flex-none items-center justify-center rounded-full border">
            <AuthorAvatar size={38} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display m-0 text-[15px] leading-tight font-extrabold">{t("contact.newMessage")}</h2>
            <p className="text-dim m-0 mt-0.5 flex items-center gap-1.5 truncate text-xs">
              <span aria-hidden="true" className="bg-signal size-1.5 flex-none rounded-full" />
              <span className="truncate">{profile.availableFor ? t("contact.availableFor", profile.availableFor) : t("contact.replyByEmail")}</span>
            </p>
          </div>
          <button type="button" onClick={copyEmail} className="border-line-3 text-soft hover:text-foreground h-7 flex-none rounded-[7px] border bg-transparent px-2.5 text-xs active:scale-[0.97]">{t("contact.copyEmail")}</button>
          <span aria-hidden="true" className="text-dim text-xs max-md:hidden">Esc</span>
          <button type="button" aria-label={t("common.close")} onClick={closeContact} className="text-dim hover:text-foreground focus-visible:ring-signal flex size-8 flex-none items-center justify-center rounded-lg outline-none focus-visible:ring-2 active:scale-[0.97]">
            <PathIcon d="M6 6l12 12M18 6L6 18" size={16} strokeWidth={2} />
          </button>
        </header>

        {queued ? (
          <ContactQueued subject={queued.subject} />
        ) : sent ? (
          <ContactSent
            onAgain={() => {
              form.reset();
              setSent(false);
            }}
          />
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
              <label htmlFor={ids.to} className={rowLabel}>{t("contact.to")}</label>
              <input id={ids.to} className={`${plainField} py-2.5`} value="Leonardo Sarmento" readOnly />
            </div>

            {/* The design has one "De" field; name and e-mail are kept in step with it. They are registered
                (so the schema's errors have a field to land on) but have no control of their own. */}
            <form.Field name="name">{() => null}</form.Field>
            <form.Field name="email">{() => null}</form.Field>
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className={rowLabel}>{t("contact.from")}</span>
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
                {(f) => <f.TextField label={t("contact.from")} hideLabel hideError className={`${underline} flex-1`} placeholder={t("contact.fromPlaceholder")} autoComplete="name email" />}
              </form.AppField>
            </div>
            <form.Subscribe selector={(state) => [...(state.fieldMeta.name?.errors ?? []), ...(state.fieldMeta.email?.errors ?? [])] as Array<{ message?: string } | undefined>}>
              {(errors) =>
                errors.length > 0 ? (
                  <div role="alert" className="text-destructive ml-[60px] pt-1 text-xs">
                    {[...new Set(errors.map((e) => e?.message))].map((m) => <p key={m} className="m-0">{m}</p>)}
                  </div>
                ) : (
                  <div className="text-faint ml-[60px] pt-1 pb-0.5 text-xs">{t("contact.fromHint")}</div>
                )
              }
            </form.Subscribe>

            <div className="flex items-center gap-3">
              <span aria-hidden="true" className={rowLabel}>{t("contact.subject")}</span>
              <form.AppField name="subject">
                {(f) => <f.TextField label={t("contact.subject")} hideLabel className={`${underline} flex-1`} placeholder={t("contact.subjectPlaceholder")} />}
              </form.AppField>
            </div>

            <form.Subscribe selector={(state) => state.values.subject}>
              {(subject) => (
                <div role="group" aria-label={t("contact.quickTopics")} className="ml-[60px] flex flex-wrap gap-1.5 pt-2.5 pb-1 max-md:ml-0">
                  {TOPICS.map((key) => t(key)).map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      aria-pressed={subject === topic}
                      onClick={() => {
                        form.setFieldValue("subject", topic);
                        dialog.current?.querySelector("textarea")?.focus();
                      }}
                      className={`rounded-full border px-2.5 py-[3px] text-xs transition-colors active:scale-[0.97] ${subject === topic ? "border-signal text-signal-soft" : "border-line-3 text-soft hover:text-foreground"}`}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              )}
            </form.Subscribe>

            <form.AppField name="body">
              {(f) => (
                <>
                  <f.TextareaField label={t("contact.message")} hideLabel className="mt-3 flex min-h-40 flex-1 flex-col [&_textarea]:field-sizing-fixed! [&_textarea]:min-h-[180px]! [&_textarea]:flex-1! [&_textarea]:resize-none! [&_textarea]:rounded-xl! [&_textarea]:border! [&_textarea]:border-line-2! [&_textarea]:bg-background/40! [&_textarea]:px-3.5! [&_textarea]:py-3! [&_textarea]:text-sm! [&_textarea]:shadow-none! [&_textarea]:ring-0! [&_textarea:focus]:border-signal!" rows={9} placeholder={t("contact.messagePlaceholder")} onModEnter={() => void form.handleSubmit()} />
                  <div className="text-faint mt-2 flex gap-2 text-xs">
                    <span className="flex-1">{t("contact.markdown")}</span>
                    <span className="tabular-nums">{f.state.value.length} / {MAX_BODY}</span>
                  </div>
                </>
              )}
            </form.AppField>

            {/* Honeypot: invisible to people and to screen readers; bots fill it. */}
            <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <form.AppField name="website">
                {(f) => <f.TextField label={t("contact.honeypot")} autoComplete="off" tabIndex={-1} hideError />}
              </form.AppField>
            </div>

            <div className="mt-4 flex items-center gap-2.5">
              <form.AppForm>
                <form.SubmitButton data-agent-confirm="Envia esta mensagem ao autor do site" className="bg-cta h-10 rounded-lg px-5 text-sm font-semibold text-white hover:bg-cta/90">
                  {t("contact.send")}
                </form.SubmitButton>
              </form.AppForm>
              <span className="text-dim text-xs">
                <kbd className="border-line-3 rounded-sm border px-1.5 py-px">Ctrl</kbd> + <kbd className="border-line-3 rounded-sm border px-1.5 py-px">Enter</kbd>
              </span>
              <span className="text-faint ml-auto text-right text-xs max-sm:hidden">{t("contact.answerByEmail")}</span>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
