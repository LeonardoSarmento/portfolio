import { describe, expect, it } from "vite-plus/test";

import { ABOUT } from "./about";
import { projectsQueryOptions } from "./projects";
import { auditResume, buildResume, isApproved, toMarkdown } from "./resume";
import { auditPdf, buildResumePdf, extractPdfText } from "./resume-pdf";

const projects = await projectsQueryOptions.queryFn!({} as never);
const build = (about: typeof ABOUT = ABOUT, list: ReadonlyArray<{ title: string; summary: string; date: string; stack: ReadonlyArray<string>; repo?: string; demo?: string }> = projects) => {
  const resume = buildResume({ about, projects: list });
  return { resume, markdown: toMarkdown(resume) };
};

describe("résumé from the site's own data", () => {
  it("uses standard ATS sections, in order, and the real facts", () => {
    const { markdown } = build();
    const headings = [...markdown.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    expect(headings).toEqual(["Resumo profissional", "Competências", "Experiência profissional", "Formação acadêmica", "Projetos de pesquisa e desenvolvimento", "Projetos pessoais", "Idiomas"]);
    expect(markdown).toContain("# Leonardo Sarmento");
    expect(markdown).toContain("Instituto SENAI de Tecnologia – Eficiência Operacional | Abr 2025 – Atual");
    expect(markdown).toContain("IEL (programa Inova Talentos) | Vitória, ES · híbrido | Mar 2024 – Abr 2025");
    expect(markdown).toContain("H3AVEN LTDA | 2024 – 2025 | Integrante");
    expect(markdown).toContain("**Inglês:**");
    expect(markdown).toContain("LABMATERIAIS | Serra, ES | Fev 2021 – Jun 2021");
    expect(markdown).toContain("leonardo.a.sarmento@gmail.com");
  });

  it("passes the whole ATS audit with the real data", () => {
    const { resume, markdown } = build();
    const checks = auditResume(resume, markdown);
    expect(checks.filter((c) => !c.ok).map((c) => `${c.id}: ${c.detail ?? ""}`)).toEqual([]);
    expect(isApproved(checks)).toBe(true);
  });

  it("grows by itself: a new job and a new project appear without touching the résumé code", () => {
    const about = {
      ...ABOUT,
      timeline: [
        ...ABOUT.timeline,
        { kind: "work" as const, start: "2026-01", end: null, title: "Tech Lead", place: "Acme", location: "Remoto", notes: ["Liderou 5 projetos."] },
      ],
    };
    const extra = [...projects, { title: "Projeto Novo", summary: "Algo novo.", date: "2026-01-01", stack: ["Bun"], repo: "https://github.com/x/novo" }];
    const { markdown } = build(about, extra);
    expect(markdown).toContain("### Tech Lead");
    expect(markdown).toContain("### Projeto Novo");
    // Most recent job first: Tech Lead (2026) before the 2025 one.
    expect(markdown.indexOf("Tech Lead")).toBeLessThan(markdown.indexOf("Instituto SENAI de Tecnologia – Eficiência Operacional |"));
  });

  it("flags what an ATS would trip on", () => {
    const messy = { ...ABOUT, intro: "Texto com seta → e emoji 🚀", timeline: [{ ...ABOUT.timeline[0]!, notes: [] }] };
    const { resume, markdown } = build(messy);
    const failed = auditResume(resume, markdown).filter((c) => !c.ok).map((c) => c.id);
    expect(failed).toEqual(expect.arrayContaining(["characters", "bullets", "sections"]));
    expect(isApproved(auditResume(resume, markdown))).toBe(false);
  });
});

describe("résumé PDF", () => {
  it("is one text column of at most 2 pages whose text can be extracted", async () => {
    const { resume } = build();
    const bytes = await buildResumePdf(resume);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    const { pages, checks } = await auditPdf(bytes, resume);
    expect(pages).toBeLessThanOrEqual(2);
    expect(checks.filter((c) => !c.ok).map((c) => c.id)).toEqual([]);
    const text = await extractPdfText(bytes);
    for (const word of ["Leonardo Sarmento", "Experiência profissional", "Formação acadêmica", "Desenvolvedor de Software", "leonardo.a.sarmento@gmail.com", "Abr 2025 – Atual"]) {
      expect(text).toContain(word);
    }
  });
});
