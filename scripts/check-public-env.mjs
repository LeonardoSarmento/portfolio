#!/usr/bin/env node
// Guarda contra vazamento de segredo para o navegador. Roda no CI depois do build.
//
// 1. Todo `VITE_*` nos `.env.schema` precisa estar marcado `@public` (vai para o cliente) e não
//    pode ter nome de segredo (SECRET, TOKEN, PASSWORD, PRIVATE, API_KEY).
// 2. O bundle do cliente (`apps/web/dist/client`) não pode conter o VALOR de nenhum segredo do
//    servidor presente no ambiente (CI de deploy) nem formatos conhecidos de credencial.
//    Só o nome não basta: bibliotecas (ex.: better-auth) citam nomes de variável no cliente.
//
// Uso: node scripts/check-public-env.mjs [--no-bundle]   (--no-bundle pula a etapa 2)
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const problems = [];

const SCHEMAS = [
  "apps/web/.env.schema",
  "apps/server/.env.schema",
  "packages/db/.env.schema",
  "packages/infra/.env.schema",
];
const SECRET_NAME = /(SECRET|TOKEN|PASSWORD|PRIVATE|API_?KEY)/i;
// Só do servidor: o valor (quando definido no ambiente) nunca pode aparecer no bundle do cliente.
const SERVER_ONLY_NAMES = [
  "BETTER_AUTH_SECRET",
  "ALCHEMY_PASSWORD",
  "AXIOM_API_KEY",
  "CLOUDFLARE_API_TOKEN",
  "AUTHOR_EMAIL",
];
const SERVER_ONLY_VALUES = SERVER_ONLY_NAMES.flatMap((name) => {
  const value = process.env[name];
  return value && value.length >= 8 ? [[name, value]] : [];
});
const CREDENTIAL_PATTERNS = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "chave privada"],
  [/\bAKIA[0-9A-Z]{16}\b/, "chave de acesso AWS"],
  [/\bgh[pousr]_[A-Za-z0-9]{36,}\b/, "token do GitHub"],
  [/\bsk-ant-[A-Za-z0-9_-]{20,}\b/, "chave da API Anthropic"],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}\b/, "token do Slack"],
];

// Etapa 1: nomes e marcação nos schemas.
for (const file of SCHEMAS) {
  const path = join(root, file);
  if (!existsSync(path)) {
    problems.push(`${file} não existe (o guard não consegue conferir as variáveis).`);
    continue;
  }
  const lines = readFileSync(path, "utf8").split(/\r?\n/);
  lines.forEach((line, i) => {
    const m = /^\s*(?:export\s+)?(VITE_[A-Za-z0-9_]*)\s*=/.exec(line);
    if (!m) {
      return;
    }
    const name = m[1];
    if (SECRET_NAME.test(name)) {
      problems.push(
        `${file}:${i + 1} ${name} tem nome de segredo, mas VITE_* vai para o navegador.`,
      );
    }
    // Procura a marcação nas linhas de comentário logo acima.
    let j = i - 1;
    let isPublic = false;
    while (j >= 0 && lines[j].startsWith("#")) {
      if (/@public\b/.test(lines[j])) {
        isPublic = true;
      }
      j--;
    }
    if (!isPublic) {
      problems.push(`${file}:${i + 1} ${name} precisa de @public (vai para o navegador).`);
    }
  });
}

// Etapa 2: bundle do cliente.
if (!process.argv.includes("--no-bundle")) {
  const dist = join(root, "apps/web/dist/client");
  if (!existsSync(dist)) {
    problems.push("apps/web/dist/client não existe. Rode `pnpm build` antes (ou use --no-bundle).");
  } else {
    const walk = (dir) =>
      readdirSync(dir).flatMap((n) => {
        const p = join(dir, n);
        return statSync(p).isDirectory() ? walk(p) : [p];
      });
    for (const file of walk(dist).filter((f) => /\.(js|mjs|css|html|json|map|txt)$/.test(f))) {
      const text = readFileSync(file, "utf8");
      const rel = relative(root, file);
      for (const [name, value] of SERVER_ONLY_VALUES) {
        if (text.includes(value)) {
          problems.push(`${rel} contém o valor de ${name} (só do servidor).`);
        }
      }
      for (const [re, label] of CREDENTIAL_PATTERNS) {
        if (re.test(text)) {
          problems.push(`${rel} contém algo com formato de ${label}.`);
        }
      }
    }
  }
}

if (problems.length > 0) {
  console.error("Variáveis expostas ao navegador:\n");
  for (const p of problems) {
    console.error(`  - ${p}`);
  }
  process.exit(1);
}
console.log("check-public-env: ok");
