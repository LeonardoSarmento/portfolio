#!/usr/bin/env node
// Turns this template into your project: renames the workspace scope, the app/stack names,
// the docs title and the GitHub repository. Idempotent for a given set of names.
//
//   node scripts/init-project.mjs --name meu-app --repo meu-usuario/meu-app [--scope meu-app] [--title "Meu App"] [--dry]
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    name: { type: "string" },
    scope: { type: "string" },
    repo: { type: "string" },
    title: { type: "string" },
    dry: { type: "boolean", default: false },
  },
});

const fail = (message) => {
  console.error(`Erro: ${message}\n`);
  console.error(
    'Uso: node scripts/init-project.mjs --name meu-app --repo usuario/meu-app [--scope meu-app] [--title "Meu App"] [--dry]',
  );
  process.exit(1);
};

const slug = /^[a-z][a-z0-9-]*$/;
const name = values.name ?? fail("--name é obrigatório (minúsculas, números e hífen).");
if (!slug.test(name)) {
  fail(`--name inválido: "${name}".`);
}
const scope = values.scope ?? name;
if (!slug.test(scope)) {
  fail(`--scope inválido: "${scope}".`);
}
const repoArg = values.repo ?? fail("--repo é obrigatório, no formato usuario/repositorio.");
const [user, repo, ...extra] = repoArg.split("/");
if (!user || !repo || extra.length > 0) {
  fail(`--repo inválido: "${repoArg}".`);
}
const title =
  values.title ??
  name.replaceAll(/(^|-)([a-z])/g, (_, sep, char) => `${sep ? " " : ""}${char.toUpperCase()}`);

// Order matters: the longer, more specific tokens first.
const replacements = [
  ["@starter", `@${scope}`],
  ["starter-server", `${name}-server`],
  ["starter-web", `${name}-web`],
  ["starter-${stage}", `${name}-\${stage}`],
  ["starter-<stage>", `${name}-<stage>`],
  ["starter application logs", `${name} application logs`],
  ['"name": "starter"', `"name": "${name}"`],
  ['  "starter",', `  "${name}",`],
  ["better-t-stack@latest starter", `better-t-stack@latest ${name}`],
  ['cookiePrefix: "starter"', `cookiePrefix: "${name}"`],
  ['`"starter"`', `\`"${name}"\``],
  ['repo: "starter"', `repo: "${repo}"`],
  ["SEU-USUARIO", user],
  ['"title": "Starter"', `"title": "${title}"`],
  ["# starter", `# ${name}`],
  ["starter/", `${name}/`],
  ["Starter ·", `${title} ·`],
];

const binary = /\.(png|jpe?g|webp|gif|ico|woff2?|ttf|pdf|bpmn)$/i;
const files = execFileSync("git", ["ls-files"], { encoding: "utf8" })
  .split("\n")
  .filter(Boolean)
  .filter(
    (file) =>
      !binary.test(file) && file !== "pnpm-lock.yaml" && file !== "scripts/init-project.mjs",
  );

let changed = 0;
for (const file of files) {
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    continue;
  }
  let next = text;
  for (const [from, to] of replacements) {
    next = next.split(from).join(to);
  }
  if (next !== text) {
    changed += 1;
    console.log(`${values.dry ? "[dry] " : ""}${file}`);
    if (!values.dry) {
      writeFileSync(file, next);
    }
  }
}

console.log(`\n${changed} arquivo(s) ${values.dry ? "seriam alterados" : "alterados"}.`);
if (!values.dry) {
  console.log(`
Próximos passos:
  1. pnpm install            (regenera o pnpm-lock.yaml com o novo escopo @${scope})
  2. Crie apps/server/.env a partir de apps/server/.env.schema (AUTHOR_EMAIL, BETTER_AUTH_SECRET...)
  3. pnpm db:generate        (se mudar o esquema) e pnpm check-types
  4. pnpm docs:dev           (a documentação em http://localhost:4000)
  5. Troque o logo em apps/fumadocs/src/components/logo.tsx e apps/fumadocs/public/logo.svg
  6. Apague o que for exemplo: produto/, ADRs que não valem para o seu caso, apps/web/src/content/posts`);
}
