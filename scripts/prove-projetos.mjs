#!/usr/bin/env node
// Proof for the projects flow (docs: Padrões → Git e entrega → Como provar), against the REAL local
// stack (`alchemy dev`: server Worker + web + local D1). Nothing is mocked.
// Screenshots go to proof/projetos/; open each PNG before claiming "done".
//
//   node scripts/prove-projetos.mjs         (set EDGE_PATH to your Edge/Chrome binary if needed)
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/projetos", name: "projetos" });
  const { text, go, shot, evaluate, viewport, noHScroll, textFits } = b;

  for (const [name, w, h, mobile] of [
    ["desktop", 1280, 800, false],
    ["celular", 390, 844, true],
  ]) {
    await viewport(w, h, mobile);

    if (mobile) {
      console.log("Celular: o cabeçalho leva a Projetos");
      await go("/posts", hasText("Olá, mundo"));
      check(
        "link Projetos na barra inferior",
        await evaluate(`!!document.querySelector('nav[aria-label="Navegação inferior"] a[href="/projetos"]')`),
      );
    }

    console.log(`Lista (${name})`);
    await go("/projetos", hasText("Um DataTable"));
    const list = await evaluate(`document.querySelector('section[aria-label="Lista de projetos"]').innerText`);
    check("lista mostra os projetos importados", list.includes("Um DataTable") && list.includes("Vários jogos"));
    check("lista com 8 projetos", (await evaluate(`document.querySelectorAll('section[aria-label="Lista de projetos"] a[href^="/projetos/"]').length`)) === 8);
    check("cada projeto aparece com a sua stack na lista, sem anexos inventados (projetos ainda não têm anexos reais)", (await evaluate(`document.querySelector('section[aria-label="Lista de projetos"] a[href="/projetos/jogos"]').innerText`)).includes("Games") && !list.includes("3 anexos"));
    check("sem link javascript:", !(await evaluate(`!!document.querySelector('a[href^="javascript:"]')`)));
    if (mobile) {
      check("a leitura não aparece junto da lista", await evaluate(`document.querySelector('main').offsetParent === null`));
      check("sem rolagem horizontal", await noHScroll());
      check("nenhum texto cortado à direita", await textFits());
    }
    await shot(`1-lista-${name}`);

    console.log(`Detalhe (${name})`);
    await go("/projetos/data-table", hasText("Ver o código"));
    const detail = await text();
    check("corpo do projeto renderizado", detail.includes("Bibliotecas Usadas") && detail.includes("DataTable"));
    check("as quebras de linha do texto aparecem (<br>)", (await evaluate(`document.querySelectorAll('main .typeset li br').length`)) >= 1);
    check("os blocos de código têm realce de sintaxe", (await evaluate(`document.querySelectorAll('main pre.tm-code span[class]').length`)) > 0);
    check("mostra a stack", ["Router", "Table"].every((t) => detail.includes(t)));
    check("botões Ver o código e Ver demonstração", detail.includes("Ver o código") && detail.includes("Ver demonstração"));
    check(
      "links externos seguros",
      await evaluate(`[...document.querySelectorAll('a[target=_blank]')].every((a) => a.rel.includes('noreferrer'))`),
    );
    if (mobile) {
      check("só a leitura aparece, com voltar", detail.includes("← Projetos") && (await evaluate(`document.querySelector('section[aria-label="Lista de projetos"]').offsetParent === null`)));
      check("sem rolagem horizontal no detalhe", await noHScroll());
      check("nenhum texto cortado à direita no detalhe", await textFits());
    }
    await shot(`2-detalhe-${name}`);

    console.log(`404 (${name})`);
    await go("/projetos/nao-existe", hasText("Projeto não encontrado"));
    check("slug inexistente mostra o 404 em português", (await text()).includes("Projeto não encontrado"));
    await shot(`3-nao-encontrado-${name}`);
  }

  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((message) => /hydrat|did not match|invalid|empty string was passed/i.test(message)));
  check("sem exceções no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  await stack.stop();
}
