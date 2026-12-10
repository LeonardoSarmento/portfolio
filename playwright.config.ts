import { defineConfig, devices } from "@playwright/test";

// Suíte e2e (padroes/testes-e2e). Só e2e: fluxo de ponta a ponta contra o app rodando.
const WEB_URL = "http://localhost:3001";
const SERVER_URL = "http://localhost:3000";
const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  // Artefatos e relatório ficam fora do Git (.gitignore).
  outputDir: "./test-results",
  reporter: CI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  // Testes isolados rodam em paralelo; no CI um worker só, para não brigar por CPU.
  fullyParallel: true,
  workers: CI ? 1 : undefined,
  // `test.only` esquecido derruba o CI em vez de rodar uma fração da suíte.
  forbidOnly: CI,
  // Retry só no CI, para o trace sair da primeira repetição. Localmente falha é falha.
  retries: CI ? 2 : 0,
  timeout: 30_000,
  expect: { timeout: 5000 },
  use: {
    baseURL: WEB_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    // Evidência de entrega: uma captura de tela por fluxo (ver padroes/testes-e2e#prova).
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    // Só o web: `dev:bare` não exige o Alchemy. Para testar fluxos com sessão, suba também o
    // servidor (porta 3000) e acrescente uma entrada aqui (padroes/testes-e2e#servidor).
    command: "pnpm web:dev",
    url: WEB_URL,
    name: "web",
    // O web exige a URL do servidor para montar o cliente tRPC, mesmo sem chamá-lo.
    env: { VITE_SERVER_URL: SERVER_URL },
    timeout: 120_000,
    reuseExistingServer: !CI,
  },
});
