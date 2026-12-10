#!/usr/bin/env node
// Convenções do projeto que o oxlint não alcança (classes Tailwind, estrutura da documentação,
// migrações imutáveis). As que o lint alcança ficam em vite.config.ts. Regra nova entra aqui ou
// lá, não em prosa no AGENTS.md: o texto só guarda o que nenhuma máquina consegue conferir.
//
// Uso: node scripts/check-conventions.mjs [--base <branch>]
//   --base  compara com origin/<branch> e falha se uma migração existente foi alterada.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const tracked = git("ls-files", "-z").split("\0").filter(Boolean);
const problems = [];
const fail = (rule, where, detail) => problems.push(`[${rule}] ${where} ${detail}`);

// --- Regras de código (regex por linha) -------------------------------------------------------
const UI = /^(apps\/web\/src|packages\/ui\/src)\/.*\.(tsx|ts|css)$/;
const WEB = /^apps\/web\/src\/.*\.(tsx|ts|css)$/;
const PALETTE =
  "red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone";

const CODE_RULES = [
  {
    id: "sem-space-utilitario",
    files: WEB,
    re: /\bspace-[xy]-\d/,
    msg: "Use flex + gap-* no lugar de space-x/space-y (padroes/ui).",
  },
  {
    id: "sem-cor-crua",
    files: WEB,
    re: new RegExp(
      String.raw`\b(?:bg|text|border(?:-[xytblrse])?|ring|fill|stroke|from|to|via|outline|divide|shadow|decoration|accent|caret|placeholder)-(?:${PALETTE})-\d{2,3}\b|\b(?:bg|text|border)-(?:white|black)\b`,
    ),
    msg: "Use tokens semânticos (bg-primary, text-destructive…), nunca cor crua (padroes/ui).",
  },
  {
    id: "sem-hex",
    files: WEB,
    re: /#(?:[0-9a-fA-F]{3,4}){1,2}\b/,
    msg: "Use tokens de cor, não hexadecimal (padroes/ui).",
    // O avatar desenha em canvas e precisa de um valor literal; a prop é tipada como `#${string}`.
    allow: ["apps/web/src/components/bot-avatar.tsx"],
  },
  {
    id: "sem-100vh",
    files: WEB,
    re: /\b100vh\b|(?<![\w-])(?:min-|max-)?h-screen(?![\w-])/,
    msg: "Use 100dvh / h-dvh: 100vh quebra com a barra do navegador no celular (padroes/ui).",
  },
  {
    id: "sem-transition-all",
    files: WEB,
    re: /\btransition-all\b|transition:\s*all\b/,
    msg: "Anime só transform e opacity; nunca transition: all (ADR 0008).",
  },
  {
    id: "sem-z-50",
    files: WEB,
    re: /\bz-50\b/,
    msg: "Não resolva sobreposição com z-50: popups usam o atributo popover/<dialog> (padroes/ui).",
  },
  {
    id: "sem-portal-nem-provider",
    files: UI,
    re: /\b(?:DialogPortal|DropdownMenuPortal|TooltipProvider|DirectionProvider)\b/,
    msg: "ui-sdk não usa portais nem TooltipProvider (ADR 0004).",
    // Os próprios componentes de UI podem definir/reexportar o que o ui-sdk fornece.
    allowDir: "packages/ui/src/components/",
  },
  {
    id: "sem-react-fc",
    files: UI,
    re: /\bReact\.(?:FC|FunctionComponent)\b|:\s*FC</,
    msg: "Tipe as props em `type XProps` e a função direto, sem React.FC (padroes/codigo).",
  },
];

for (const file of tracked) {
  const rules = CODE_RULES.filter(
    (r) =>
      r.files.test(file) &&
      !r.allow?.includes(file) &&
      !(r.allowDir && file.startsWith(r.allowDir)),
  );
  if (rules.length === 0) {
    continue;
  }
  const lines = readFileSync(join(root, file), "utf8").split(/\r?\n/);
  lines.forEach((line, i) => {
    for (const r of rules) {
      if (r.re.test(line)) {
        fail(r.id, `${file}:${i + 1}`, r.msg);
      }
    }
  });
}

// --- Segredos e arquivos que nunca entram no Git ---------------------------------------------
for (const file of tracked) {
  if (/(^|\/)\.env(\.[^/]+)?$/.test(file) && !file.endsWith(".env.schema")) {
    fail("sem-env-versionado", file, "arquivo .env não pode ser versionado (use o .env.schema).");
  }
}

// --- Documentação: página registrada no meta.json e ADR no registro ----------------------------
const DOCS = "apps/fumadocs/content/docs";
const mdx = tracked.filter(
  (f) => f.startsWith(`${DOCS}/`) && f.endsWith(".mdx") && !/\.en\.mdx$/.test(f),
);
const registered = new Map();
for (const file of mdx) {
  const dir = dirname(file);
  const metaPath = join(dir, "meta.json");
  if (!registered.has(dir)) {
    registered.set(
      dir,
      existsSync(join(root, metaPath))
        ? (JSON.parse(readFileSync(join(root, metaPath), "utf8")).pages ?? null)
        : null,
    );
  }
  const pages = registered.get(dir);
  const name = basename(file, ".mdx");
  if (pages && !pages.includes(name)) {
    fail(
      "pagina-fora-do-meta",
      file,
      `não está em "pages" de ${metaPath}; ela não aparece na barra lateral.`,
    );
  }
}

const adrs = mdx.filter((f) => /\/\d{4}-[^/]+\.mdx$/.test(f));
const adrIndex = readFileSync(join(root, `${DOCS}/decisoes/index.mdx`), "utf8");
const seen = new Map();
for (const file of adrs) {
  const num = basename(file).slice(0, 4);
  if (seen.has(num)) {
    fail("adr-duplicado", file, `número ${num} já usado em ${seen.get(num)}.`);
  }
  seen.set(num, file);
  const slug = basename(file, ".mdx");
  if (!adrIndex.includes(`/${slug})`)) {
    fail("adr-fora-do-registro", file, "falta a linha na tabela de decisoes/index.mdx.");
  }
}

// --- Migrações aplicadas são imutáveis --------------------------------------------------------
const baseIdx = process.argv.indexOf("--base");
if (baseIdx !== -1) {
  const base = process.argv[baseIdx + 1];
  if (!base || base.startsWith("--")) {
    console.error("check-conventions: --base exige o nome da branch (ex.: --base develop).");
    process.exit(2);
  }
  try {
    git("rev-parse", "--verify", "--quiet", `origin/${base}`);
  } catch {
    console.error(
      `check-conventions: origin/${base} não existe aqui. Busque a base (fetch-depth: 0).`,
    );
    process.exit(2);
  }
  // Três pontos = a partir do ancestral comum: o que a base mudou depois do corte não conta
  // contra este PR, então remoção (D) também é segura de acusar.
  const diff = git(
    "diff",
    "--name-status",
    `origin/${base}...HEAD`,
    "--",
    "packages/db/src/migrations",
  );
  for (const line of diff.split("\n").filter(Boolean)) {
    const [status, ...paths] = line.split("\t");
    // Só migração nova (A) é permitida: alterada (M), renomeada (R) ou removida (D) não.
    if (status.startsWith("M") || status.startsWith("R") || status.startsWith("D")) {
      fail(
        "migracao-imutavel",
        paths.join(" -> "),
        "migração existente na base não pode ser editada, renomeada nem removida; crie outra (ADR 0032).",
      );
    }
  }
}

if (problems.length > 0) {
  console.error(`check-conventions: ${problems.length} problema(s)\n`);
  for (const p of problems) {
    console.error(`  - ${p}`);
  }
  process.exit(1);
}
console.log("check-conventions: ok");
