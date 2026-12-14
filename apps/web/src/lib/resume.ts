/**
 * The résumé, built from what the site already knows: the About facts (lib/about.ts) and the
 * projects (content/projects). Nothing is written twice, so the résumé grows by itself: a new
 * timeline item or a new project shows up here, in the Markdown on screen and in the PDF.
 *
 * One list of blocks is the single source: `toMarkdown` writes it as Markdown (what the page
 * shows) and the PDF renderer (resume-pdf.ts) draws the same blocks, so the two cannot disagree.
 * `auditResume` then checks the result against the usual ATS (applicant tracking system) rules.
 */
import { formatPeriod } from "./about";
import type { ABOUT, TimelineItem } from "./about";

export type ResumeSource = {
  about: Partial<Pick<typeof ABOUT, "github" | "practices">> & Pick<typeof ABOUT, "name" | "role" | "city" | "intro" | "focus" | "availableFor" | "tools" | "skills" | "languages" | "rdProjects" | "timeline" | "links">;
  projects: ReadonlyArray<{ title: string; summary: string; date: string; stack: ReadonlyArray<string>; repo?: string; demo?: string; resume?: boolean; resumeTitle?: string; resumeSummary?: string }>;
};

/** What the PDF draws and the Markdown writes, in order. */
export type Block =
  | { type: "name"; text: string }
  | { type: "headline"; text: string }
  | { type: "contact"; text: string }
  | { type: "section"; text: string }
  | { type: "entry"; title: string; meta: string }
  | { type: "bullet"; text: string; label?: string }
  | { type: "paragraph"; text: string };

export type Resume = {
  name: string;
  headline: string;
  blocks: Array<Block>;
  /** Plain keywords, for the PDF metadata. */
  keywords: Array<string>;
};

/** The headings an ATS looks for. Keep them standard: a clever title can make the section invisible. */
export const SECTION = {
  summary: "Resumo profissional",
  skills: "Competências",
  experience: "Experiência profissional",
  education: "Formação acadêmica",
  research: "Projetos de pesquisa e desenvolvimento",
  projects: "Projetos pessoais",
  languages: "Idiomas",
} as const;

/** The résumé is for one or two pages: only the newest personal projects go in (all stay on the site). A project can opt out with `curriculo: nao`. */
const MAX_PROJECTS = 5;

const byStartDesc = (a: TimelineItem, b: TimelineItem) => b.start.localeCompare(a.start);

/** "https://github.com/x" → "github.com/x": shown in full as text, never hidden behind a label. */
const bare = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

export function buildResume({ about, projects }: ResumeSource): Resume {
  const blocks: Array<Block> = [];
  const headline = about.role ?? "Desenvolvedor de Software";

  blocks.push({ type: "name", text: about.name }, { type: "headline", text: headline });
  const contact = [about.city, about.links.email, about.links.linkedin && bare(about.links.linkedin), about.links.github && bare(about.links.github)].filter(
    (part): part is string => Boolean(part),
  );
  if (contact.length > 0) {
    blocks.push({ type: "contact", text: contact.join(" | ") });
  }

  if (about.intro) {
    blocks.push({ type: "section", text: SECTION.summary }, { type: "paragraph", text: about.intro });
    if (about.focus) {
      blocks.push({ type: "paragraph", text: `Foco atual: ${about.focus}.` });
    }
  }

  // The author's own list first, then the site's tools that it does not already name ("React" is "React.js").
  const norm = (name: string) => name.toLowerCase().replace(/\.js$/, "");
  const named = new Set(about.skills.map(norm));
  const skills = [...about.skills, ...about.tools.map((tool) => tool.name).filter((name) => !named.has(norm(name)))];
  if (skills.length > 0) {
    blocks.push({ type: "section", text: SECTION.skills }, { type: "bullet", label: "Tecnologias", text: skills.join(", ") });
    for (const line of about.practices?.resume ?? []) {
      blocks.push({ type: "bullet", label: line.label, text: line.text });
    }
    const { github } = about;
    if (github) {
      const languages = github.languages.slice(0, 3).map(([name]) => name).join(", ");
      blocks.push({
        type: "bullet",
        label: "Código aberto",
        text: `${github.publicRepos} repositórios públicos em github.com/${github.user} desde ${github.since} (${languages}), com componentes reutilizáveis de formulário e tabela e um template front-end.`,
      });
    }
  }

  const entries = (kind: TimelineItem["kind"]) => about.timeline.filter((item) => item.kind === kind).sort(byStartDesc);
  const addTimeline = (heading: string, items: Array<TimelineItem>) => {
    if (items.length === 0) {
      return;
    }
    blocks.push({ type: "section", text: heading });
    for (const item of items) {
      blocks.push({ type: "entry", title: item.title, meta: [item.place, item.location, formatPeriod(item, "Atual")].filter(Boolean).join(" | ") });
      for (const note of item.notes) {
        blocks.push({ type: "bullet", text: note });
      }
    }
  };
  addTimeline(SECTION.experience, entries("work"));
  addTimeline(SECTION.education, entries("education"));

  const research = [...about.rdProjects].sort((a, b) => b.since - a.since);
  if (research.length > 0) {
    blocks.push({ type: "section", text: SECTION.research });
    for (const project of research) {
      blocks.push({ type: "entry", title: project.title, meta: [project.client, project.years, project.role].filter(Boolean).join(" | ") });
      blocks.push({ type: "bullet", text: project.summary });
    }
  }

  const recent = projects.filter((project) => project.resume !== false).sort((a, b) => b.date.localeCompare(a.date)).slice(0, MAX_PROJECTS);
  if (recent.length > 0) {
    blocks.push({ type: "section", text: SECTION.projects });
    for (const project of recent) {
      const links = [project.demo, project.repo].filter((url): url is string => Boolean(url)).map(bare);
      blocks.push({ type: "entry", title: project.resumeTitle ?? project.title, meta: links.join(" | ") });
      blocks.push({ type: "bullet", text: project.resumeSummary ?? project.summary });
      // A project with its own short résumé line is already compact: the stack list is for the ones that are not.
      if (!project.resumeSummary && project.stack.length > 0) {
        blocks.push({ type: "bullet", label: "Tecnologias", text: project.stack.join(", ") });
      }
    }
  }

  if (about.languages.length > 0) {
    blocks.push({ type: "section", text: SECTION.languages });
    for (const language of about.languages) {
      blocks.push({ type: "bullet", label: language.name, text: language.level });
    }
  }

  return {
    name: about.name,
    headline,
    blocks,
    keywords: [...new Set([...skills, ...recent.flatMap((project) => project.stack)])],
  };
}

/** Escapes what Markdown would read as formatting, so the text comes out as written. */
const escapeMd = (text: string) => text.replaceAll(/([\\`*_[\]<>])/g, "\\$1");

/** The Markdown shown on screen. Plain on purpose: headings, paragraphs and "-" lists, no tables or images. */
export function toMarkdown(resume: Resume): string {
  const out: Array<string> = [];
  // Blocks are paragraphs separated by a blank line, except consecutive bullets, which form one list.
  resume.blocks.forEach((block, i) => {
    const text = "text" in block ? escapeMd(block.text) : "";
    const inList = block.type === "bullet" && resume.blocks[i - 1]?.type === "bullet";
    let line: string;
    switch (block.type) {
      case "name":
        line = `# ${text}`;
        break;
      case "section":
        line = `## ${text}`;
        break;
      case "entry":
        line = `### ${escapeMd(block.title)}${block.meta ? `\n\n${escapeMd(block.meta)}` : ""}`;
        break;
      case "bullet":
        line = block.label ? `- **${escapeMd(block.label)}:** ${text}` : `- ${text}`;
        break;
      default:
        line = text;
    }
    out.push(inList ? `\n${line}` : `\n\n${line}`);
  });
  return `${out.join("").trim()}\n`;
}

// ---------------------------------------------------------------------------------------------
// ATS audit

export type AuditCheck = {
  id: string;
  label: string;
  ok: boolean;
  /** "error" breaks the parse (a failing check blocks "approved"); "warn" is advice. */
  level: "error" | "warn";
  detail?: string;
};

/** The characters the PDF's standard fonts can draw (Windows-1252), which is also what ATS read safely. */
const CP1252_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
export const isPdfSafe = (char: string) => {
  const code = char.codePointAt(0) ?? 0;
  return code === 9 || code === 10 || (code >= 32 && code <= 126) || (code >= 160 && code <= 255) || CP1252_EXTRA.includes(char);
};

const MONTH_YEAR = "(?:Jan|Fev|Mar|Abr|Mai|Jun|Jul|Ago|Set|Out|Nov|Dez) \\d{4}";
const PERIOD = new RegExp(`${MONTH_YEAR} – (?:${MONTH_YEAR}|Atual)$`);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function auditResume(resume: Resume, markdown: string): Array<AuditCheck> {
  const checks: Array<AuditCheck> = [];
  const add = (id: string, label: string, ok: boolean, level: AuditCheck["level"] = "error", detail?: string) =>
    checks.push({ id, label, ok, level, detail });

  const sections = resume.blocks.filter((b) => b.type === "section").map((b) => b.text);
  const contact = resume.blocks.find((b) => b.type === "contact")?.text ?? "";
  const plain = resume.blocks.map((b) => ("text" in b ? `${"label" in b && b.label ? `${b.label}: ` : ""}${b.text}` : `${b.title} ${b.meta}`)).join("\n");

  add("name", "Nome completo (nome e sobrenome) no topo, como título", resume.name.trim().split(/\s+/).length >= 2 && markdown.startsWith(`# ${resume.name}`));
  add("contact-email", "E-mail de contato válido e escrito por extenso", contact.split(" | ").some((part) => EMAIL.test(part)));
  add("contact-city", "Cidade e estado informados", /,\s*[A-Z]{2}\b/.test(contact), "warn");
  add("contact-links", "Links (LinkedIn, GitHub) escritos por extenso, não escondidos atrás de um rótulo", /linkedin\.com\//.test(contact) && /github\.com\//.test(contact), "warn");

  const required = [SECTION.summary, SECTION.skills, SECTION.experience, SECTION.education];
  const missing = required.filter((name) => !sections.includes(name));
  add("sections", "Seções com os títulos padrão que o ATS reconhece", missing.length === 0, "error", missing.length > 0 ? `Faltam: ${missing.join(", ")}` : undefined);
  add("sections-order", "Resumo, competências, experiência e formação, nessa ordem", required.every((name, i) => i === 0 || sections.indexOf(name) > sections.indexOf(required[i - 1]!)) && missing.length === 0);

  const entries = (heading: string) => {
    const out: Array<{ title: string; meta: string; bullets: number }> = [];
    let inSection = false;
    for (const block of resume.blocks) {
      if (block.type === "section") {
        inSection = block.text === heading;
      } else if (inSection && block.type === "entry") {
        out.push({ title: block.title, meta: block.meta, bullets: 0 });
      } else if (inSection && block.type === "bullet" && out.length > 0) {
        out.at(-1)!.bullets += 1;
      }
    }
    return out;
  };
  const jobs = entries(SECTION.experience);
  const study = entries(SECTION.education);
  const dated = [...jobs, ...study];
  const badDates = dated.filter((entry) => !PERIOD.test(entry.meta));
  add("dates", "Datas no mesmo formato em toda entrada (Mmm AAAA – Mmm AAAA ou Atual)", badDates.length === 0, "error", badDates[0] ? `Sem data válida: ${badDates[0].title}` : undefined);

  const startOf = (meta: string) => /(\w{3}) (\d{4}) –/.exec(meta);
  const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const keys = jobs.map((job) => {
    const m = startOf(job.meta);
    return m ? Number(m[2]) * 12 + months.indexOf(m[1]!) : 0;
  });
  add("reverse-chronological", "Experiência em ordem cronológica reversa (a mais recente primeiro)", keys.every((key, i) => i === 0 || keys[i - 1]! >= key));
  add("bullets", "Toda experiência e formação descreve o que foi feito, em marcadores", dated.every((entry) => entry.bullets > 0), "error", dated.find((entry) => entry.bullets === 0)?.title);
  add("metrics", "Há resultados com números (valores, quantidade de projetos ou clientes)", /R\$|\b\d+ (?:projetos|empresas|clientes)\b/.test(plain), "warn");

  add("placeholders", "Nenhum texto provisório entre colchetes", !/\[[^\]]+\]/.test(plain));
  const unsafe = [...new Set([...plain].filter((char) => !isPdfSafe(char)))];
  add("characters", "Só caracteres que o PDF e o ATS leem sem erro (sem setas, ícones ou emoji)", unsafe.length === 0, "error", unsafe.length > 0 ? `Evite: ${unsafe.join(" ")}` : undefined);
  add("markup", "Sem tabelas, imagens, HTML nem colunas no Markdown", !/^\s*\|.*\|\s*$/m.test(markdown) && !/!\[/.test(markdown) && !/<\/?[a-z]/i.test(markdown.replaceAll(/\\</g, "")));
  const words = plain.split(/\s+/).filter(Boolean).length;
  add("length", "Tamanho de 1 a 2 páginas (até cerca de 900 palavras)", words >= 150 && words <= 900, "warn", `${words} palavras`);
  const listed = resume.blocks.find((b) => b.type === "bullet" && b.label === "Tecnologias" && resume.blocks.indexOf(b) < resume.blocks.findIndex((x) => x.type === "section" && x.text === SECTION.experience));
  const skillCount = listed && "text" in listed ? listed.text.split(",").length : 0;
  add("keywords", "Palavras-chave (tecnologias) listadas em Competências", skillCount >= 3, "warn", `${skillCount} tecnologias`);

  return checks;
}

/** Approved when no "error" check fails; advice ("warn") never blocks. */
export const isApproved = (checks: ReadonlyArray<AuditCheck>) => checks.every((check) => check.ok || check.level === "warn");

export const RESUME_FILE = "curriculo-leonardo-sarmento.pdf";
