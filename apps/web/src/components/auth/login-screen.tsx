import { Input } from "@portfolio/ui/components/input";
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

const field = z.object({
  name: z.string().min(2, "Escreva seu nome."),
  email: z.email("Falta o domínio do e-mail."),
  password: z.string().min(8, "Use pelo menos 8 caracteres."),
});

const FEATURES: Array<[string, string]> = [
  ["M4 20l1-5L16 4l4 4L9 19z", "Publicar e editar posts"],
  ["M3 6h18v12H3zM3 7l9 7 9-7", "Ler as mensagens recebidas"],
  ["M3 4h18v5H3zM5 9v10h14V9M10 13h4", "Rascunhos salvos em qualquer aparelho"],
];

const label = "text-[13px] font-medium text-[#d4d4d4]";
// The design's field: a 48 px box that lights its border on focus; the input inside is bare.
const box = "flex h-12 items-center gap-2 rounded-[10px] border bg-card px-3.5 transition-colors focus-within:border-signal";
const bare = "h-full w-full min-w-0 flex-1 rounded-none border-0 bg-transparent p-0 text-base text-foreground shadow-none ring-0 outline-none focus-visible:ring-0 dark:bg-transparent md:text-base placeholder:text-faint";

/**
 * Design 36 (desktop) and 31 (phone): sign-in, and the sign-up that only exists during the bootstrap
 * window (ADR 0020). Outside it there is one form, "Entrar", and no tab to a sign-up the server
 * would refuse. There is no social sign-in: the site has no OAuth providers.
 */
export function LoginScreen({ bootstrap }: { bootstrap: boolean }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("in");
  const [phase, setPhase] = useState<Phase>("idle");
  const [reveal, setReveal] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = (signingIn ? field.omit({ name: true }) : field).safeParse({ name, email, password });
    if (!parsed.success) {
      setProblem(parsed.error.issues[0]?.message ?? "Confira os campos.");
      setPhase("error");
      return;
    }
    setPhase("sending");
    setProblem(null);
    const done = {
      onSuccess: () => {
        toast.success(signingIn ? "Você entrou" : "Conta criada");
        void navigate({ to: "/dashboard" });
      },
      onError: (error: { error: { message?: string; status?: number; statusText?: string } }) => {
        const credentials = error.error.status === 401 || error.error.status === 400;
        setProblem(signingIn && credentials ? "E-mail ou senha incorretos. Confira e tente de novo." : error.error.message || "Não foi possível agora. Tente de novo.");
        setPhase("error");
      },
    };
    if (signingIn) {
      await authClient.signIn.email({ email, password }, done);
    } else {
      await authClient.signUp.email({ email, password, name }, done);
    }
  }

  const heading = signingIn ? "Entrar" : "Criar conta";
  const bot = sending ? "thinking" : failed ? "blocked" : "idle";

  return (
    <div className="font-ui bg-background text-foreground flex min-h-svh flex-col text-sm md:flex-row">
      {/* Desktop: the pitch, centred on the dotted background with its aurora, and what the account is for. */}
      <aside className="relative isolate hidden flex-1 flex-col overflow-hidden border-r border-line bg-side md:flex">
        <AmbientBackground />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-24 -z-10 size-[520px] rounded-full bg-[radial-gradient(circle,rgba(74,222,128,0.14),transparent_70%)]" />
        <div className="flex flex-1 flex-col px-14 pt-8 pb-8">
        <Link to="/posts" className="text-dim inline-flex min-h-11 items-center gap-2 self-start text-[13px] hover:text-foreground">
          <PathIcon d="M15 6l-6 6 6 6" size={18} strokeWidth={2} />Voltar para a caixa de entrada
        </Link>
        <div className="my-auto flex max-w-[480px] flex-col gap-6">
          <span className="border-line-2 bg-card/70 flex size-[132px] items-center justify-center rounded-full border shadow-[0_0_80px_rgba(74,222,128,0.16)]">
            <BotAvatar size={96} state={bot} still={!sending && !failed} />
          </span>
          <div className="text-signal-soft text-[11px] font-semibold tracking-[0.1em] uppercase">Área do autor</div>
          <h1 className="font-display m-0 text-[52px] leading-[1.05] font-extrabold tracking-tight">Entre para <span className="text-signal-soft">escrever.</span></h1>
          <p className="text-dim m-0 text-base leading-[1.65]">
            Este é o seu espaço, Leonardo: publique posts, guarde rascunhos e leia as mensagens que chegam pelo formulário de contato.
          </p>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
            {FEATURES.map(([d, text]) => (
              <li key={text} className="border-line bg-background/60 flex items-center gap-3.5 rounded-xl border px-4 py-3 text-sm backdrop-blur-sm">
                <span className="text-signal-soft bg-line flex size-9 flex-none items-center justify-center rounded-lg"><PathIcon d={d} size={18} strokeWidth={1.9} /></span>
                <span className="text-soft">{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="text-faint text-xs">Leonardo Sarmento · Desenvolvedor de Software</div>
        </div>
      </aside>

      {/* Phone: the pitch is short, and the form is the sheet at the bottom. */}
      <header className="relative isolate flex flex-1 flex-col overflow-hidden md:hidden">
        <AmbientBackground />
        <div className="flex flex-1 flex-col gap-4 px-6 pt-3 pb-6">
        <Link to="/posts" aria-label="Voltar" className="text-dim -ml-2 flex size-11 items-center justify-center"><PathIcon d="M15 6l-6 6 6 6" size={22} strokeWidth={2} /></Link>
        <div className="mt-auto flex flex-col gap-3">
          <BotAvatar size={80} state={bot} still={!sending && !failed} />
          <h1 className="font-display m-0 text-[32px] leading-[1.1] font-extrabold">{signingIn ? "Bem-vindo de volta." : "Crie sua conta."}</h1>
          <p className="text-dim m-0 text-[15px] leading-normal">Seu espaço de autor: posts, rascunhos e mensagens.</p>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {FEATURES.map(([d, text]) => (
              <li key={text} className="flex items-center gap-2.5 text-[13px] text-soft">
                <span className="text-signal-soft bg-line flex size-7 flex-none items-center justify-center rounded-lg"><PathIcon d={d} size={16} strokeWidth={1.9} /></span>{text}
              </li>
            ))}
          </ul>
        </div>
        </div>
      </header>

      <main className="relative isolate flex items-center justify-center overflow-hidden rounded-t-[22px] border-t border-[#2e2e2e] bg-[#141414] px-5 pt-5 pb-[calc(20px+env(safe-area-inset-bottom,0px))] shadow-[0_-20px_60px_rgba(0,0,0,0.6)] md:flex-1 md:rounded-none md:border-t-0 md:bg-background md:p-14 md:shadow-none">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_100%_0%,rgba(74,222,128,0.09),transparent_70%)]" />
        <section aria-label="Acesso" className="flex w-full max-w-[380px] flex-col gap-6 max-md:gap-4 md:max-w-[440px] md:rounded-2xl md:border md:border-line md:bg-card/60 md:p-8 md:shadow-[0_30px_80px_rgba(0,0,0,0.45)] md:backdrop-blur-sm">
          {bootstrap ? (
            <div role="group" aria-label="Modo" className="relative grid grid-cols-2 rounded-xl border border-line bg-card p-[3px] max-md:bg-[#0f0f0f]">
              <span aria-hidden="true" data-pill className="absolute top-[3px] left-[3px] h-10 w-[calc(50%-3px)] rounded-[9px] bg-[#2a2a2a] transition-transform duration-200 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none max-md:h-11" style={{ transform: `translateX(${signingIn ? 0 : 100}%)` }} />
              {(["in", "up"] as const).map((m) => (
                <button key={m} type="button" aria-pressed={mode === m} onClick={() => go(m)} className={`relative h-10 rounded-[9px] bg-transparent text-sm font-semibold max-md:h-11 max-md:text-[15px] ${mode === m ? "text-foreground" : "text-dim hover:text-foreground"}`}>
                  {m === "in" ? "Entrar" : "Criar conta"}
                </button>
              ))}
            </div>
          ) : null}

          <div className="max-md:hidden">
            <h2 className="font-display m-0 text-[26px] font-extrabold">{heading}</h2>
            <p className="text-dim m-0 mt-1.5 text-sm leading-normal">{signingIn ? "Use o e-mail da sua conta." : "Crie a sua conta de autor."}</p>
          </div>

          {failed && problem && signingIn ? (
            <div role="alert" className="flex items-start gap-2.5 rounded-[10px] border border-[#7f1d1d] bg-[#220d0d] px-3.5 py-3 text-[13px] leading-normal text-[#fecaca]">
              <PathIcon d="M12 3a9 9 0 100 18 9 9 0 000-18zM12 8v5M12 16.5v.5" size={16} strokeWidth={2} className="mt-0.5 flex-none text-[#f87171]" />{problem}
            </div>
          ) : null}

          <form noValidate onSubmit={submit} className="flex flex-col gap-4">
            {signingIn ? null : (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="name" className={label}>Nome</label>
                <div className={`${box} border-[#333]`}><Input id="name" name="name" autoComplete="name" placeholder="Seu nome" value={name} onChange={(e) => setName(e.target.value)} className={bare} /></div>
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className={label}>E-mail</label>
              <div className={`${box} ${failed ? "border-[#f87171]" : "border-[#333]"}`}><Input id="email" name="email" type="email" autoComplete="email" placeholder="voce@exemplo.com" value={email} aria-invalid={failed || undefined} onChange={(e) => setEmail(e.target.value)} className={bare} /></div>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-baseline">
                <label htmlFor="password" className={`${label} flex-1`}>Senha</label>
                {signingIn ? <button type="button" onClick={() => setForgot((v) => !v)} aria-expanded={forgot} className="text-dim min-h-6 text-xs hover:text-foreground">Esqueci a senha</button> : null}
              </div>
              <div className={`${box} ${failed ? "border-[#f87171]" : "border-[#333]"}`}>
                <Input id="password" name="password" type={reveal ? "text" : "password"} autoComplete={signingIn ? "current-password" : "new-password"} placeholder="Mínimo de 8 caracteres" value={password} aria-invalid={failed || undefined} onChange={(e) => setPassword(e.target.value)} className={bare} />
                <button type="button" aria-label={reveal ? "Ocultar senha" : "Mostrar senha"} aria-pressed={reveal} onClick={() => setReveal((v) => !v)} className="text-dim -mr-2 flex size-9 flex-none items-center justify-center rounded-lg hover:text-foreground">
                  <PathIcon d={reveal ? "M3 3l18 18M10.6 6.2A9.8 9.8 0 0112 6c6 0 10 6 10 6a17 17 0 01-3.2 3.7M6.6 6.7C3.6 8.6 2 12 2 12s4 7 10 7a9.6 9.6 0 004-.9M9.9 9.9a3 3 0 004.2 4.2" : "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z"} size={18} strokeWidth={1.8} />
                </button>
              </div>
            </div>
            {forgot && signingIn ? (
              <p role="note" className="text-dim m-0 rounded-[10px] border border-line bg-card px-3.5 py-3 text-[13px] leading-normal">
                Perdeu o acesso? A senha é trocada direto no banco do projeto, por você.
              </p>
            ) : null}
            {failed && problem && !signingIn ? <span role="alert" className="text-xs text-[#f87171]">{problem}</span> : null}
            <button type="submit" aria-busy={sending} disabled={sending} className="bg-cta flex h-12 items-center justify-center gap-2.5 rounded-[10px] text-[15px] font-semibold text-white transition-[transform,opacity] active:scale-[0.97] disabled:opacity-70 max-md:h-[54px] max-md:rounded-[14px] max-md:text-base hover:[@media(hover:hover)]:bg-[#2a7330]">
              {sending ? <PathIcon d="M12 3a9 9 0 019 9" size={18} strokeWidth={2.5} className="animate-spin motion-reduce:animate-none" /> : null}
              {sending ? (signingIn ? "Entrando…" : "Criando…") : heading}
            </button>
          </form>

          <p className="text-faint m-0 text-center text-xs leading-[1.55]">
            {signingIn ? "Área restrita ao autor. Só o necessário fica guardado: nome, e-mail e sessão." : "Esta conta será a do autor do site. Só o necessário fica guardado: nome, e-mail e sessão."}
          </p>
        </section>
      </main>
    </div>
  );
}
