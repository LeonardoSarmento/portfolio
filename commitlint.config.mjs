// Conventional Commits (ver /docs/padroes/git-e-entrega). O semantic-release lê estes tipos
// para decidir a versão: fix = patch, feat = minor, `!` ou BREAKING CHANGE = major.
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "type-enum": [
      2,
      "always",
      ["feat", "fix", "refactor", "perf", "docs", "test", "build", "ci", "chore", "revert"],
    ],
    // Escopos conhecidos geram aviso, não bloqueio.
    "scope-enum": [
      1,
      "always",
      [
        "web",
        "server",
        "ui",
        "db",
        "docs",
        "inbox",
        "editor",
        "api",
        "auth",
        "infra",
        "deps",
        "release",
      ],
    ],
    // Mesma regra do pr-title.yml: não começar em maiúscula (permite nomes como useQuery e TanStack).
    "subject-case": [2, "never", ["sentence-case", "start-case", "pascal-case", "upper-case"]],
    "subject-full-stop": [2, "never", "."],
    "header-max-length": [2, "always", 100],
  },
};
