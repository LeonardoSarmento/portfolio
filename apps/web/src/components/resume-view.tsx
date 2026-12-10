import { useQuery } from "@tanstack/react-query";
import { CheckCircleIcon, DownloadSimpleIcon, WarningCircleIcon, XCircleIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";

import { AmbientBackground } from "@/components/ambient";
import { MarkdownBody } from "@/components/markdown";
import { MenuButton } from "@/components/mobile-nav";
import { ABOUT } from "@/lib/about";
import { projectsQueryOptions } from "@/lib/projects";
import { RESUME_FILE, auditResume, buildResume, isApproved, toMarkdown } from "@/lib/resume";
import type { AuditCheck } from "@/lib/resume";

type PdfState = { status: "building" } | { status: "ready"; url: string; pages: number; checks: Array<AuditCheck> } | { status: "failed" };

/**
 * The résumé: Markdown on screen, a PDF to download, and the ATS audit of both. It is built from the
 * About facts and the projects (lib/resume.ts), so it grows as they do.
 */
export function ResumeView() {
  const projects = useQuery(projectsQueryOptions);
  const resume = useMemo(() => buildResume({ about: ABOUT, projects: projects.data ?? [] }), [projects.data]);
  const markdown = useMemo(() => toMarkdown(resume), [resume]);
  const textChecks = useMemo(() => auditResume(resume, markdown), [resume, markdown]);
  const [pdf, setPdf] = useState<PdfState>({ status: "building" });
  const [copied, setCopied] = useState(false);

  // The PDF is drawn in the browser, after the page: the library is only fetched here.
  useEffect(() => {
    let url: string | undefined;
    let cancelled = false;
    setPdf({ status: "building" });
    import("@/lib/resume-pdf")
      .then(async ({ auditPdf, buildResumePdf }) => {
        const bytes = await buildResumePdf(resume);
        const audit = await auditPdf(bytes, resume);
        if (cancelled) {
          return;
        }
        url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
        setPdf({ status: "ready", url, pages: audit.pages, checks: audit.checks });
      })
      .catch(() => !cancelled && setPdf({ status: "failed" }));
    return () => {
      cancelled = true;
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [resume]);

  const checks = pdf.status === "ready" ? [...textChecks, ...pdf.checks] : textChecks;
  const approved = isApproved(checks);
  const passed = checks.filter((check) => check.ok).length;
  const button = "border-line-3 inline-flex h-9 items-center gap-2 rounded-lg border px-3.5 text-[13px] active:scale-[0.97] hover:[@media(hover:hover)]:bg-row-hover";

  async function copy() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked: the Markdown is on screen to select.
    }
  }

  return (
    <div className="font-ui flex h-full min-h-0 text-sm">
      <main className="relative isolate flex min-w-0 flex-1 flex-col overflow-y-auto">
        <AmbientBackground />
        <div className="border-line text-dim flex items-center gap-1.5 border-b px-4 py-2.5 text-[13px] md:px-6">
          <span className="md:hidden"><MenuButton /></span>
          <Link to="/sobre" className="hover:underline">Sobre</Link><span aria-hidden="true">/</span><span className="text-foreground">Currículo</span>
        </div>

        <div className="flex flex-col gap-8 px-5 py-8 md:px-12 xl:flex-row xl:items-start">
          <article aria-label="Currículo" className="min-w-0 flex-1 xl:max-w-[720px]" data-testid="resume">
            <div className="mb-6 flex flex-wrap items-center gap-2.5">
              <h1 className="font-display m-0 mr-auto text-[28px] font-extrabold">Currículo</h1>
              {pdf.status === "ready" ? (
                <a href={pdf.url} download={RESUME_FILE} data-testid="resume-download" className={`${button} bg-cta border-transparent font-semibold text-white`}>
                  <DownloadSimpleIcon size={16} aria-hidden="true" />Baixar PDF
                </a>
              ) : (
                <span aria-disabled="true" className={`${button} text-dim border-dashed`}>{pdf.status === "failed" ? "PDF indisponível" : "Gerando o PDF…"}</span>
              )}
              <button type="button" onClick={() => void copy()} className={button}>{copied ? "Markdown copiado" : "Copiar Markdown"}</button>
            </div>
            <div className="border-line bg-card rounded-[14px] border px-6 py-5 md:px-9 md:py-7" data-testid="resume-markdown">
              <MarkdownBody>{markdown}</MarkdownBody>
            </div>
          </article>

          <aside aria-label="Auditoria ATS" data-testid="ats-audit" className="border-line bg-card flex w-full flex-none flex-col gap-3 rounded-[14px] border p-5 xl:sticky xl:top-6 xl:w-[320px]">
            <h2 className="font-display m-0 text-[15px] font-extrabold">Auditoria ATS</h2>
            <p data-testid="ats-verdict" className={`m-0 text-[13px] font-semibold ${approved ? "text-signal-soft" : "text-destructive"}`}>
              {approved ? "Aprovado" : "Reprovado"} · {passed} de {checks.length} verificações
              {pdf.status === "ready" ? ` · PDF com ${pdf.pages} ${pdf.pages === 1 ? "página" : "páginas"}` : ""}
            </p>
            <p className="text-dim m-0 text-xs leading-normal">
              Coluna única, títulos padrão, datas no mesmo formato, texto real (não imagem) e fonte padrão. O currículo se monta sozinho a partir da trajetória e dos projetos do site.
            </p>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {checks.map((check) => (
                <li key={check.id} data-ok={check.ok} className="flex items-start gap-2 text-[13px] leading-snug">
                  {check.ok ? (
                    <CheckCircleIcon size={16} weight="fill" className="text-signal mt-px flex-none" aria-label="Passou" />
                  ) : check.level === "warn" ? (
                    <WarningCircleIcon size={16} weight="fill" className="mt-px flex-none text-[#fbbf24]" aria-label="Atenção" />
                  ) : (
                    <XCircleIcon size={16} weight="fill" className="text-destructive mt-px flex-none" aria-label="Falhou" />
                  )}
                  <span className="min-w-0">
                    {check.label}
                    {check.detail ? <span className="text-dim"> · {check.detail}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </main>
    </div>
  );
}
