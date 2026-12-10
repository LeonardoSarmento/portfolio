import cloudflare from "@cloudflare/oxlint-config/vite-plus";
import { defineConfig } from "vite-plus";

// Convenções que antes viviam só em prosa (AGENTS.md, padroes/): agora o lint as impõe.
// Dívida conhecida do template fica em overrides nomeados mais abaixo; novas violações falham.
const bannedImports = [
  { name: "sonner", message: "Use o toast de @starter/ui/components/toast (ADR 0004)." },
  { name: "@libsql/client", message: "O banco é D1 com drizzle-orm/d1 (padroes/db)." },
  { name: "libsql", message: "O banco é D1 com drizzle-orm/d1 (padroes/db)." },
  { name: "drizzle-zod", message: "Use drizzle-orm/zod (padroes/db)." },
  { name: "react-router-dom", message: "Importe de @tanstack/react-router." },
  { name: "react-hotkeys-hook", message: "Use @tanstack/react-hotkeys (ADR 0017)." },
  {
    name: "@tanstack/react-table",
    importNames: ["useReactTable", "getCoreRowModel", "getSortedRowModel"],
    message: "Table v9: use useTable, createSortedRowModel e as features (ADR 0018).",
  },
];

export default defineConfig({
  lint: {
    extends: [cloudflare],
    plugins: [...cloudflare.plugins, "node"],
    env: cloudflare.env,
    ignorePatterns: [
      ...cloudflare.ignorePatterns,
      // Tooling and generated files we do not own.
      ".claude/**",
      ".agents/**",
      ".cursor/**",
      "**/routeTree.gen.ts",
      "apps/*/cloudflare-env.d.ts",
      "apps/*/src/env.ts",
      "packages/*/src/env.ts",
      "node_modules/**",
      "**/node_modules/**",
      "apps/web/dist/**",
      "apps/web/.vinxi/**",
      "apps/web/.tanstack/**",
      "apps/web/src/routeTree.gen.ts",
      "apps/server/dist/**",
      "packages/db/dist/**",
      ".alchemy/**",
      ".wrangler/**",
      "**/.wrangler/**",
    ],
    rules: {
      // Namespace imports are the idiom of Effect, Alchemy, Drizzle schemas and Radix.
      "import/no-namespace": "off",
      "no-restricted-imports": ["error", { paths: bannedImports }],
      // Export nomeado, exceto onde o framework exige default (padroes/codigo).
      "import/no-default-export": "error",
      "typescript/no-explicit-any": "error",
      "typescript/consistent-type-imports": "error",
      "no-restricted-properties": [
        "error",
        {
          property: "ensureQueryData",
          message:
            'Obsoleto: use queryClient.query({ ...opts, staleTime: "static" }) (padroes/tanstack/query).',
        },
        {
          property: "fetchQuery",
          message: "Obsoleto: use queryClient.query (padroes/tanstack/query).",
        },
        {
          property: "prefetchQuery",
          message:
            "Obsoleto: use void queryClient.query(opts).catch(noop) (padroes/tanstack/query).",
        },
        {
          property: "transaction",
          message: "D1 não suporta transações: use db.batch([...]) (ADR 0033).",
        },
      ],
    },
    overrides: [
      {
        // O framework ou a ferramenta exige `export default` nestes arquivos.
        files: [
          "**/*.config.{ts,mjs,cjs,js}",
          "**/vite.config.ts",
          "packages/infra/alchemy.run.ts",
          "apps/server/src/index.ts",
          "apps/web/src/server.ts",
          "apps/fumadocs/src/components/search.tsx",
        ],
        rules: { "import/no-default-export": "off" },
      },
      {
        // Sem asChild: composição por `render` (ADR 0004); componentes de UI nunca o aceitam.
        files: ["apps/web/**", "packages/ui/**"],
        rules: {
          "react/forbid-component-props": [
            "error",
            { forbid: [{ propName: "asChild", message: "Use render={<… />} (ADR 0004)." }] },
          ],
        },
      },
      {
        // Pacotes e o web não leem ambiente solto (padroes/principios).
        files: ["packages/**", "apps/web/**"],
        rules: { "node/no-process-env": "error" },
      },
      {
        // CLI scripts print to the terminal on purpose.
        files: ["scripts/**"],
        rules: { "no-console": "off" },
      },
      {
        // ADR boundaries (SOLID, see /docs/padroes/principios): the web never imports
        // server runtime; type-only imports of the router are allowed.
        files: ["apps/web/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              paths: bannedImports,
              patterns: [
                {
                  group: ["@starter/db", "@starter/db/**", "@starter/auth", "@starter/auth/**"],
                  message: "The web must not import server packages (ADR 0016).",
                },
                {
                  group: ["@starter/api", "@starter/api/**"],
                  allowTypeImports: true,
                  message: "The web may only `import type` from the API.",
                },
              ],
            },
          ],
        },
      },
      {
        // Packages never depend on apps; api/auth do not create their own DB client.
        files: ["packages/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              paths: bannedImports,
              patterns: [
                {
                  group: ["drizzle-orm/d1"],
                  message: "Only @starter/db creates the client; others receive `Database`.",
                },
              ],
            },
          ],
        },
      },
      {
        files: ["packages/db/src/client/**"],
        rules: { "no-restricted-imports": "off" },
      },
      {
        // Template/shadcn code and legacy web files still to be aligned (tracked in the audit).
        files: ["apps/web/**", "packages/ui/**"],
        rules: {
          "typescript/no-non-null-assertion": "off",
          "react/button-has-type": "off",
          "react/set-state-in-effect": "off",
          "quality/no-unsafe-dictionary-type": "off",
          "quality/no-known-value-widening": "off",
        },
      },
      {
        // Generated by Alchemy; the triple-slash reference is its documented form.
        files: ["apps/server/src/env.server.ts"],
        rules: { "typescript/triple-slash-reference": "off" },
      },
    ],
    options: {
      typeAware: false,
      typeCheck: false,
    },
  },
  fmt: {
    ignorePatterns: [
      "node_modules/**",
      "**/node_modules/**",
      "apps/web/dist/**",
      "apps/web/.vinxi/**",
      "apps/web/.tanstack/**",
      "apps/web/src/routeTree.gen.ts",
      "apps/server/dist/**",
      "packages/db/dist/**",
      ".alchemy/**",
      ".wrangler/**",
      "**/.wrangler/**",
    ],
    singleQuote: false,
    semi: true,
    sortPackageJson: true,
  },
  staged: {
    "*.{js,ts,jsx,tsx,vue,svelte,json,jsonc,css,md}": "vp check --fix",
  },
});
