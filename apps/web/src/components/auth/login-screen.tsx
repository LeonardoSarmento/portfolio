import { useAppForm } from "@portfolio/form/public";
import { useT } from "@/i18n/react";
import type { TextKey, Translate } from "@/i18n/translate";
import { toast } from "@portfolio/ui/components/toast";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import z from "zod";

import { AmbientBackground } from "@/components/layout/ambient";
import { BotAvatar } from "@/components/ui/bot-avatar";
import { PathIcon } from "@/components/ui/path-icon";
import { authClient } from "@/lib/auth-client";

type Mode = "in" | "up";
type Phase = "idle" | "sending" | "error";

/** The sign-in rules, with their messages in the language of the page. */
const fieldFor = (t: Translate) =>
  z.object({
    name: z.string().min(2, t("login.nameError")),
    email: z.email(t("login.emailError")),
    password: z.string().min(8, t("login.passwordError")),
  });

const FEATURES: ReadonlyArray<[string, TextKey]> = [
  ["M4 20l1-5L16 4l4 4L9 19z", "login.featurePublish"],
  ["M3 6h18v12H3zM3 7l9 7 9-7", "login.featureMessages"],
  ["M3 4h18v5H3zM5 9v10h14V9M10 13h4", "login.featureDrafts"],
];

// The design's field: a 48 px box that lights its border on focus. The shared controls carry their own
// frame, so the look is set on the wrapper (the password's toggle keeps room on the right).
const fieldLook =
  "gap-1.5 [&_label]:text-[13px]! [&_label]:font-medium! [&_label]:text-soft! [&_input]:h-12! [&_input]:rounded-[10px]! [&_input]:bg-card! [&_input]:pl-3.5! [&_input]:text-base! [&_input]:text-foreground! [&_input]:shadow-none! [&_input]:ring-0! [&_input:focus]:border-signal! [&_input]:placeholder:text-faint md:[&_input]:text-base! [&_[data-slot=password-input-control]]:pr-11! [&_[data-slot=password-input-toggle]]:size-9! [&_[data-slot=password-input-toggle]]:right-1.5! [&_[data-slot=password-input-toggle]_svg]:size-[18px]!";
const border = (failed: boolean) => (failed ? "[&_input]:border-[#f87171]!" : "[&_input]:border-line-2!");

/**
 * Design 36 (desktop) and 31 (phone): sign-in, and the sign-up that only exists during the bootstrap
 * window (ADR 0020). Outside it there is one form, "Entrar", and no tab to a sign-up the server
 * would refuse. There is no social sign-in: the site has no OAuth providers.
 */
export function LoginScreen({ bootstrap }: { bootstrap: boolean }) {
  const navigate = useNavigate();
  const t = useT();
  const field = fieldFor(t);
  const [mode, setMode] = useState<Mode>("in");
  const [phase, setPhase] = useState<Phase>("idle");
  const [problem, setProblem] = useState<string | null>(null);
  const [forgot, setForgot] = useState(false);
  const signingIn = mode === "in";
  const sending = phase === "sending";
  const failed = phase === "error";

  function go(next: Mode) {
    setMode(next);
    setPhase("idle");
    setProblem(null);
  }

  const form = useAppForm({
    defaultValues: { name: "", email: "", password: "" },
    onSubmit: async ({ value: { name, email, password } }) => {
      const parsed = (signingIn ? field.omit({ name: true }) : field).safeParse({ name, email, password });
      if (!parsed.success) {
        setProblem(parsed.error.issues[0]?.message ?? t("login.checkFields"));
        setPhase("error");
        return;
      }
      setPhase("sending");
      setProblem(null);
      const done = {
        onSuccess: () => {
          toast.success(signingIn ? t("login.signedIn") : t("login.accountCreated"));
          void navigate({ to: "/dashboard" });
        },
        onError: (error: { error: { message?: string; status?: number; statusText?: string } }) => {
          const credentials = error.error.status === 401 || error.error.status === 400;
          setProblem(signingIn && credentials ? t("login.wrongCredentials") : error.error.message || t("login.genericError"));
          setPhase("error");
        },
      };
      if (signingIn) {
        await authClient.signIn.email({ email, password }, done);
      } else {
        await authClient.signUp.email({ email, password, name }, done);
      }
    },
  });

  const heading = signingIn ? t("login.signIn") : t("login.createAccount");
  const bot = sending ? "thinking" : failed ? "blocked" : "idle";

  return (
    <div className="font-ui bg-background text-foreground flex min-h-svh flex-col text-sm md:flex-row">
      {/* Desktop: the pitch, centred on the dotted background with its aurora, and what the account is for. */}
      <aside className="relative isolate hidden flex-1 flex-col overflow-hidden border-r border-line bg-side md:flex">
        <AmbientBackground />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-24 -z-10 size-[520px] rounded-full bg-[radial-gradient(circle,rgba(74,222,128,0.14),transparent_70%)]" />
        <div className="flex flex-1 flex-col px-14 pt-8 pb-8">
        <Link to="/posts" className="text-dim inline-flex min-h-11 items-center gap-2 self-start text-[13px] hover:text-foreground">
          <PathIcon d="M15 6l-6 6 6 6" size={18} strokeWidth={2} />{t("reader.backToInbox")}
        </Link>
        <div className="my-auto flex max-w-[480px] flex-col gap-6">
          <span className="border-line-2 bg-card/70 flex size-[132px] items-center justify-center rounded-full border shadow-[0_0_80px_rgba(74,222,128,0.16)]">
            <BotAvatar size={96} state={bot} />
          </span>
          <div className="text-signal-soft text-[11px] font-semibold tracking-[0.1em] uppercase">{t("login.authorArea")}</div>
          <h1 className="font-display m-0 text-[52px] leading-[1.05] font-extrabold tracking-tight">{t("login.headingStart")}<span className="text-signal-soft">{t("login.headingEnd")}</span></h1>
          <p className="text-dim m-0 text-base leading-[1.65]">
            {t("login.pitch")}
          </p>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
            {FEATURES.map(([d, text]) => (
              <li key={text} className="border-line bg-background/60 flex items-center gap-3.5 rounded-xl border px-4 py-3 text-sm backdrop-blur-sm">
                <span className="text-signal-soft bg-line flex size-9 flex-none items-center justify-center rounded-lg"><PathIcon d={d} size={18} strokeWidth={1.9} /></span>
                <span className="text-soft">{t(text)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="text-faint text-xs">{t("login.role")}</div>
        </div>
      </aside>

      {/* Phone: the pitch is short, and the form is the sheet at the bottom. */}
      <header className="relative isolate flex flex-1 flex-col overflow-hidden md:hidden">
        <AmbientBackground />
        <div className="flex flex-1 flex-col gap-4 px-6 pt-3 pb-6">
        <Link to="/posts" aria-label={t("login.back")} className="text-dim -ml-2 flex size-11 items-center justify-center"><PathIcon d="M15 6l-6 6 6 6" size={22} strokeWidth={2} /></Link>
        <div className="mt-auto flex flex-col gap-3">
          <BotAvatar size={80} state={bot} />
          <h1 className="font-display m-0 text-[32px] leading-[1.1] font-extrabold">{signingIn ? t("login.welcomeBack") : t("login.createYours")}</h1>
          <p className="text-dim m-0 text-[15px] leading-normal">{t("login.space")}</p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {FEATURES.map(([d, text]) => (
              <li key={text} className="flex items-center gap-2.5 text-[13px] text-soft">
                <span className="text-signal-soft bg-line flex size-7 flex-none items-center justify-center rounded-lg"><PathIcon d={d} size={16} strokeWidth={1.9} /></span>{t(text)}
              </li>
            ))}
          </ul>
        </div>
        </div>
      </header>

      <main className="relative isolate flex items-center justify-center overflow-hidden rounded-t-[22px] border-t border-line-2 bg-background px-5 pt-5 pb-[calc(20px+env(safe-area-inset-bottom,0px))] shadow-[0_-20px_60px_rgba(0,0,0,0.6)] md:flex-1 md:rounded-none md:border-t-0 md:bg-background md:p-14 md:shadow-none">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_100%_0%,rgba(74,222,128,0.09),transparent_70%)]" />
        <section aria-label={t("login.access")} className="flex w-full max-w-[380px] flex-col gap-6 max-md:gap-4 md:max-w-[440px] md:rounded-2xl md:border md:border-line md:bg-card/60 md:p-8 md:shadow-[0_30px_80px_rgba(0,0,0,0.45)] md:backdrop-blur-sm">
          {bootstrap ? (
            <div role="group" aria-label={t("login.mode")} className="relative grid grid-cols-2 rounded-xl border border-line bg-card p-[3px] max-md:bg-side">
              <span aria-hidden="true" data-pill className="absolute top-[3px] left-[3px] h-10 w-[calc(50%-3px)] rounded-[9px] bg-selected transition-transform duration-200 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none max-md:h-11" style={{ transform: `translateX(${signingIn ? 0 : 100}%)` }} />
              {(["in", "up"] as const).map((m) => (
                <button key={m} type="button" aria-pressed={mode === m} onClick={() => go(m)} className={`relative h-10 rounded-[9px] bg-transparent text-sm font-semibold max-md:h-11 max-md:text-[15px] ${mode === m ? "text-foreground" : "text-dim hover:text-foreground"}`}>
                  {m === "in" ? t("login.signIn") : t("login.createAccount")}
                </button>
              ))}
            </div>
          ) : null}

          <div className="max-md:hidden">
            <h2 className="font-display m-0 text-[26px] font-extrabold">{heading}</h2>
            <p className="text-dim m-0 mt-1.5 text-sm leading-normal">{signingIn ? t("login.useEmail") : t("login.createAuthor")}</p>
          </div>

          {failed && problem && signingIn ? (
            <div role="alert" className="dark flex items-start gap-2.5 rounded-[10px] border border-[#7f1d1d] bg-[#220d0d] px-3.5 py-3 text-[13px] leading-normal text-[#fecaca]">
              <PathIcon d="M12 3a9 9 0 100 18 9 9 0 000-18zM12 8v5M12 16.5v.5" size={16} strokeWidth={2} className="mt-0.5 flex-none text-[#f87171]" />{problem}
            </div>
          ) : null}

          <form noValidate onSubmit={(event) => { event.preventDefault(); void form.handleSubmit(); }} className="flex flex-col gap-4">
            {signingIn ? null : (
              <form.AppField name="name">
                {(f) => <f.TextField label={t("login.name")} hideError className={`${fieldLook} ${border(false)}`} autoComplete="name" placeholder={t("login.yourName")} />}
              </form.AppField>
            )}
            <form.AppField name="email">
              {(f) => <f.TextField label={t("login.email")} hideError type="email" className={`${fieldLook} ${border(failed)}`} autoComplete="email" placeholder={t("login.emailPlaceholder")} />}
            </form.AppField>
            <div className="relative">
              <form.AppField name="password">
                {(f) => <f.PasswordField label={t("login.password")} hideError className={`${fieldLook} ${border(failed)}`} autoComplete={signingIn ? "current-password" : "new-password"} placeholder={t("login.passwordPlaceholder")} />}
              </form.AppField>
              {signingIn ? <button type="button" onClick={() => setForgot((v) => !v)} aria-expanded={forgot} className="text-dim absolute top-0 right-0 min-h-6 text-xs hover:text-foreground">{t("login.forgot")}</button> : null}
            </div>
            {forgot && signingIn ? (
              <p role="note" className="text-dim m-0 rounded-[10px] border border-line bg-card px-3.5 py-3 text-[13px] leading-normal">
                {t("login.forgotHelp")}
              </p>
            ) : null}
            {failed && problem && !signingIn ? <span role="alert" className="text-xs text-[#f87171]">{problem}</span> : null}
            <button type="submit" aria-busy={sending} disabled={sending} className="bg-cta flex h-12 items-center justify-center gap-2.5 rounded-[10px] text-[15px] font-semibold text-white transition-[transform,opacity] active:scale-[0.97] disabled:opacity-70 max-md:h-[54px] max-md:rounded-[14px] max-md:text-base hover:[@media(hover:hover)]:bg-[#2a7330]">
              {sending ? <PathIcon d="M12 3a9 9 0 019 9" size={18} strokeWidth={2.5} className="animate-spin motion-reduce:animate-none" /> : null}
              {sending ? (signingIn ? t("login.signingIn") : t("login.creating")) : heading}
            </button>
          </form>

          <p className="text-faint m-0 text-center text-xs leading-[1.55]">
            {signingIn ? t("login.privacySignIn") : t("login.privacySignUp")}
          </p>
        </section>
      </main>
    </div>
  );
}
