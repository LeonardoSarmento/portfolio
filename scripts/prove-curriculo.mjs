#!/usr/bin/env node
// Proof for the résumé (/curriculo), against the REAL local stack: the Markdown on screen, the PDF it
// generates and downloads, and the ATS audit of both. The résumé is built from the About facts and
// the projects, so the proof also checks that what is on those pages is what is on the résumé.
// Screenshots go to proof/curriculo/; open each PNG before claiming "done".
//
//   node scripts/prove-curriculo.mjs        (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/curriculo", name: "curriculo" });
  const { text, go, shot, evaluate, viewport, noHScroll, textFits, waitFor } = b;

  check("o servidor responde 200 em /curriculo e o HTML já traz o texto", await (async () => {
    const response = await fetch(`${stack.webUrl}/curriculo`);
    return response.status === 200 && (await response.text()).includes("Experiência profissional");
  })());

  await viewport(1360, 900, false);
  await go("/curriculo", hasText("Experiência profissional"));
  await waitFor(`!!document.querySelector('[data-testid=resume-download]')`, 15_000);
  await sleep(400);
  const page = await text();

  console.log("Markdown na tela");
  const headings = await evaluate(`[...document.querySelectorAll('[data-testid=resume-markdown] h2')].map((h) => h.textContent.trim())`);
  check("seções padrão de ATS, nesta ordem", JSON.stringify(headings) === JSON.stringify(["Resumo profissional", "Competências", "Experiência profissional", "Formação acadêmica", "Projetos de pesquisa e desenvolvimento", "Projetos pessoais", "Idiomas"]));
  check("traz o nome, o e-mail e os links por extenso", ["Leonardo Sarmento", "leonardo.a.sarmento@gmail.com", "linkedin.com/in/leonardo-araujo-sarmento", "github.com/LeonardoSarmento"].every((t) => page.includes(t)));
  check("traz as experiências do Sobre, a mais recente primeiro, com datas padronizadas", page.indexOf("Instituto SENAI de Tecnologia – Eficiência Operacional | Abr 2025 – Atual") > 0 && page.indexOf("Abr 2025 – Atual") < page.indexOf("Mar 2024 – Abr 2025") && page.indexOf("Mar 2024 – Abr 2025") < page.indexOf("Fev 2023 – Mar 2024"));
  check("traz a formação do Sobre", page.includes("Engenharia Civil") && page.includes("Especialização em Arquitetura de Software"));
  check("traz os projetos de P&D e os idiomas do Lattes", ["H3AVEN LTDA", "ArcelorMittal Brasil S.A.", "Binahki", "Coordenador", "Inglês:", "Espanhol:"].every((t) => page.includes(t)));
  check("traz os cinco projetos escolhidos, com endereço por extenso", ["NutriCheck", "nutricheck.leosarmento.com", "Homefig", "homefig.leosarmento.com", "DynamicForm", "dynamicform.leosarmento.com", "DataTable", "datatable.leosarmento.com"].every((t) => page.includes(t)));
  check("o projeto de games não está no currículo", !page.includes("Vários jogos para você se divertir") && !page.includes("games.leosarmento.com"));
  check("sem texto provisório entre colchetes", !/\[[A-ZÀ-Ú][^\]]*\]/.test(await evaluate(`document.querySelector('[data-testid=resume-markdown]').innerText`)));
  check("sem tabela nem imagem no currículo", await evaluate(`document.querySelectorAll('[data-testid=resume-markdown] table, [data-testid=resume-markdown] img').length === 0`));

  console.log("Auditoria ATS");
  const verdict = await evaluate(`document.querySelector('[data-testid=ats-verdict]').innerText`);
  check(`aprovado, sem verificação falhando (${verdict})`, verdict.startsWith("Aprovado") && (await evaluate(`document.querySelectorAll('[data-testid=ats-audit] li[data-ok=false]').length`)) === 0);
  check("a auditoria inclui as do PDF (páginas, texto extraível)", /PDF com [12] página/.test(verdict) && (await text()).includes("Texto real no PDF"));

  console.log("PDF");
  const pdf = await evaluate(`(async () => { const a = document.querySelector('[data-testid=resume-download]'); const r = await fetch(a.href); const b = new Uint8Array(await r.arrayBuffer()); return { name: a.getAttribute('download'), size: b.length, head: String.fromCharCode(...b.slice(0, 5)), type: r.headers.get('content-type') }; })()`, true);
  check("o botão baixa um PDF de verdade, com nome sem espaço nem acento", pdf.name === "curriculo-leonardo-sarmento.pdf" && pdf.head === "%PDF-" && pdf.size > 2000);
  await shot("1-curriculo-desktop");
  await viewport(1360, 2600, false);
  await sleep(500);
  await shot("2-curriculo-completo");
  await viewport(1360, 900, false);

  console.log("Celular");
  await viewport(390, 844, true);
  await go("/curriculo", hasText("Experiência profissional"));
  await waitFor(`!!document.querySelector('[data-testid=resume-download]')`, 15_000);
  await sleep(500);
  check("sem rolagem horizontal", await noHScroll());
  check("nenhum texto cortado à direita", await textFits());
  await shot("3-curriculo-celular");

  console.log("Do Sobre para o currículo");
  await viewport(1280, 800, false);
  await go("/", hasText("Oi, eu sou o Leonardo"));
  await evaluate(`[...document.querySelectorAll('footer a')].find((a) => a.textContent.includes('Currículo')).click()`);
  await waitFor(`location.pathname === '/curriculo'`, 8000);
  check("o botão Currículo do Sobre abre a página", (await evaluate(`location.pathname`)) === "/curriculo");

  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((message) => /hydrat|did not match|invalid|empty string was passed/i.test(message)));
  check("sem exceções não tratadas no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  await stack.stop();
}
