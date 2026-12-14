import { useQuery } from "@tanstack/react-query";
import { useT } from "@/i18n/react";
import { CheckCircleIcon, DownloadSimpleIcon, WarningCircleIcon, XCircleIcon } from "@phosphor-icons/react";
import { whenSettled } from "@/lib/settled";
import { useEffect, useMemo, useState } from "react";

import { AmbientBackground } from "@/components/layout/ambient";
import { MarkdownBody } from "@/components/ui/markdown";
import { PageHeader } from "@/components/layout/page-header";
import { aboutWithProfile, mergeProfile, useSiteSettings } from "@/lib/settings";
import { projectsQueryOptions } from "@/lib/projects";
import { RESUME_FILE, auditResume, buildResume, isApproved, toMarkdown } from "@/lib/resume";
import type { AuditCheck } from "@/lib/resume";

type PdfState = { status: "building" } | { status: "ready"; url: string; pages: number; checks: Array<AuditCheck> } | { status: "failed" };

/**
 * The résumé: Markdown on screen, a PDF to download, and the ATS audit of both. It is built from the
 * About facts and the projects (lib/resume.ts), so it grows as they do.
 */
export function ResumeView() {
  const t = useT();
  const projects = useQuery(projectsQueryOptions);
  const overrides = useSiteSettings()?.profile;
  const about = useMemo(() => aboutWithProfile(mergeProfile(overrides as Parameters<typeof mergeProfile>[0])), [overrides]);
  const resume = useMemo(() => buildResume({ about, projects: projects.data ?? [] }), [about, projects.data]);
  const markdown = useMemo(() => toMarkdown(resume), [resume]);
  const textChecks = useMemo(() => auditResume(resume, markdown), [resume, markdown]);
  const [pdf, setPdf] = useState<PdfState>({ status: "building" });
  const [copied, setCopied] = useState(false);
  const [view, setView] = useState<"text" | "pdf">("text");

  // The PDF is drawn in the browser, after the page: the library is only fetched here.
  useEffect(() => {
    let url: string | undefined;
    let cancelled = false;
    setPdf({ status: "building" });
    // After the page has settled: building the PDF is a few hundred ms of work that the text above does not wait for.
    Promise.all([whenSettled(), import("@/lib/resume-pdf")])
      .then(async ([, { auditPdf, buildResumePdf }]) => {
        if (cancelled) {
          return;
        }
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

  const showPdf = view === "pdf" && pdf.status === "ready";
  const failing = checks.filter((check) => !check.ok);
  const passing = checks.filter((check) => check.ok);
  const shown = [...failing, ...passing];
  const percent = checks.length === 0 ? 0 : Math.round((passed / checks.length) * 100);
  const tab = (on: boolean) => `h-8 rounded-md px-3 text-[13px] font-medium transition-colors ${on ? "bg-selected text-foreground" : "text-dim hover:text-foreground"}`;

  return (
    <div className="font-ui flex h-full min-h-0 text-sm">
      <main className="relative isolate flex min-w-0 flex-1 flex-col overflow-y-auto [scrollbar-gutter:stable]">
        <AmbientBackground />
        <PageHeader
          trail={[{ label: t("nav.about"), to: "/" }, { label: t("about.resume") }]}
          meta={
            <span className={approved ? "text-signal-soft" : "text-destructive"}>
              ATS: {approved ? t("resumePage.atsApproved") : t("resumePage.atsRejected")} · {t("resumePage.ofChecks", passed, checks.length)}
              {pdf.status === "ready" ? t("resumePage.pdfPages", pdf.pages) : ""}
            </span>
          }
        />

        <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-6 px-5 py-8 md:px-10">
          <header className="flex flex-wrap items-end gap-x-6 gap-y-4">
            <div className="min-w-0 flex-[1_1_320px]">
              <h1 className="font-display m-0 text-[34px] leading-tight font-extrabold">{t("about.resume")}</h1>
              <p className="text-dim m-0 mt-1.5 max-w-[560px] leading-relaxed">{t("resumePage.built")}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {pdf.status === "ready" ? (
                <a href={pdf.url} download={RESUME_FILE} data-testid="resume-download" className={`${button} bg-cta border-transparent font-semibold text-white`}>
                  <DownloadSimpleIcon size={16} aria-hidden="true" />{t("resumePage.downloadPdf")}
                </a>
              ) : (
                <span aria-disabled="true" className={`${button} text-dim border-dashed`}>{pdf.status === "failed" ? t("resumePage.pdfUnavailable") : t("resumePage.pdfBuilding")}</span>
              )}
              <button type="button" onClick={() => void copy()} className={button}>{copied ? t("resumePage.markdownCopied") : t("resumePage.copyMarkdown")}</button>
            </div>
          </header>

          <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
            <article aria-label={t("about.resume")} className="flex min-w-0 flex-1 flex-col gap-3" data-testid="resume">
              {/* While the PDF is being built the switch is already there, invisible: when it is ready nothing below it moves. */}
              {pdf.status !== "failed" ? (
                <div role="group" aria-label={t("resumePage.format")} aria-hidden={pdf.status !== "ready"} inert={pdf.status !== "ready"} className={`border-line bg-card hidden w-fit gap-1 rounded-lg border p-1 md:flex ${pdf.status === "ready" ? "" : "invisible"}`}>
                  <button type="button" aria-pressed={view === "text"} onClick={() => setView("text")} className={tab(view === "text")}>{t("resumePage.text")}</button>
                  <button type="button" aria-pressed={view === "pdf"} onClick={() => setView("pdf")} className={tab(view === "pdf")}>PDF</button>
                </div>
              ) : null}
              {showPdf ? (
                <iframe title={t("resumePage.pdfPreview")} src={pdf.url} className="border-line bg-card hidden h-[78svh] min-h-[520px] w-full rounded-[14px] border md:block" />
              ) : null}
              {/* On a phone the PDF view is not offered, so the text stays (it is only hidden where the frame shows). */}
              <div className={`border-line bg-card rounded-[14px] border px-6 py-6 md:px-10 md:py-9 ${showPdf ? "md:hidden" : ""}`} data-testid={showPdf ? undefined : "resume-markdown"}>
                <MarkdownBody>{markdown}</MarkdownBody>
              </div>
            </article>

            <aside aria-label={t("resumePage.auditLabel")} data-testid="ats-audit" className="border-line bg-card flex w-full flex-none flex-col gap-4 rounded-[14px] border p-5 xl:sticky xl:top-6 xl:w-[340px]">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display m-0 text-[15px] font-extrabold">{t("resumePage.audit")}</h2>
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${approved ? "border-signal text-signal-soft" : "border-destructive text-destructive"}`}>{approved ? t("resumePage.approved") : t("resumePage.rejected")}</span>
              </div>
              <div>
                <div role="progressbar" aria-label={t("resumePage.checksPassed")} aria-valuemin={0} aria-valuemax={checks.length} aria-valuenow={passed} className="bg-field-2 h-1.5 overflow-hidden rounded-full">
                  <div className={`h-full rounded-full transition-[width] duration-300 ease-out ${approved ? "bg-signal" : "bg-destructive"}`} style={{ width: `${percent}%` }} />
                </div>
                <p data-testid="ats-verdict" className={`m-0 mt-2 text-[13px] font-semibold ${approved ? "text-signal-soft" : "text-destructive"}`}>
                  {approved ? t("resumePage.approved") : t("resumePage.rejected")} · {t("resumePage.checksSummary", passed, checks.length)}
                  {pdf.status === "ready" ? t("resumePage.pdfPages", pdf.pages) : ""}
                </p>
              </div>
              <p className="text-dim m-0 text-xs leading-normal">
                {t("resumePage.atsHint")}
              </p>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {shown.map((check) => (
                  <li key={check.id} data-ok={check.ok} className="flex items-start gap-2 text-[13px] leading-snug">
                    {check.ok ? (
                      <CheckCircleIcon size={16} weight="fill" className="text-signal mt-px flex-none" aria-label={t("resumePage.passedLabel")} />
                    ) : check.level === "warn" ? (
                      <WarningCircleIcon size={16} weight="fill" className="mt-px flex-none text-[#fbbf24]" aria-label={t("resumePage.warningLabel")} />
                    ) : (
                      <XCircleIcon size={16} weight="fill" className="text-destructive mt-px flex-none" aria-label={t("resumePage.failedLabel")} />
                    )}
                    <span className="min-w-0">
                      {check.label}
                      {check.detail ? <span className="text-dim"> · {check.detail}</span> : null}
                    </span>
                  </li>
                ))}
              </ul>
              {passing.length > 0 && failing.length > 0 ? <p className="text-faint m-0 text-[11px]">{t("resumePage.failedFirst")}</p> : null}
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
