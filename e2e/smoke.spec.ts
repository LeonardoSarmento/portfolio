import { expect, test } from "@playwright/test";

// Fumaça: as páginas públicas renderizam sem erro de página. Não exige o servidor (porta 3000).
test("a página de login renderiza o formulário", async ({ page }, testInfo) => {
  const pageErrors: Array<Error> = [];
  page.on("pageerror", (error) => pageErrors.push(error));

  await page.goto("/login");

  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByLabel(/password|senha/i)).toBeVisible();
  expect(pageErrors).toEqual([]);

  // Prova visual: aberta e conferida por uma pessoa antes de afirmar "pronto".
  await page.screenshot({ path: testInfo.outputPath("login.png"), fullPage: true });
});
