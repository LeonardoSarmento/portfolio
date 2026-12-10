// Fluxo de branches: develop (integração) -> staging (HML) -> main (PROD).
// main publica versões estáveis (1.2.0); staging publica 1.2.0-rc.N; develop publica 1.2.0-beta.N.
//
// Sem @semantic-release/git nem changelog em arquivo: o histórico de versões é a página de
// Releases do GitHub. Assim o release nunca precisa commitar em branch protegida nem gera
// commit que precise voltar de main para develop.
module.exports = {
  branches: [
    "main",
    { name: "staging", prerelease: "rc", channel: "rc" },
    { name: "develop", prerelease: "beta", channel: "beta" },
  ],
  plugins: [
    "@semantic-release/commit-analyzer",
    "@semantic-release/release-notes-generator",
    "@semantic-release/github",
  ],
};
