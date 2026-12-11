#!/usr/bin/env node
// Proof for the rich-text editor (docs: Padrões → Git e entrega → Como provar), against the REAL
// local stack: editing in the visual mode with the toolbar, the fidelity rule on a real post,
// autosave, the unsaved-changes prompt, and an agent driving the form through ui-sdk's bridge.
// The author account is created through the real sign-up route during a bootstrap window and
// removed afterwards, with the posts this run created. Nothing is mocked.
// Screenshots go to proof/editor/; open each PNG before claiming "done".
//
//   node scripts/prove-editor.mjs           (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { bootstrapAuthor, loginThroughTheScreen, removeAuthor } from "./lib/author.mjs";
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { startStack } from "./lib/stack.mjs";

const RUN_START = Date.now();
const SLUGS = ["visual-de-verdade", "com-comentario", "autosalvo", "feito-por-agente", "post-no-celular"];
const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl} (cadastro aberto só nesta prova)`);

const row = (slug) => withD1((db) => db.prepare("select * from post where slug = ?").get(slug));
let author;
let b;
try {
  if (SLUGS.some((slug) => row(slug))) {
    throw new Error(`Já existe um post com um destes endereços no D1 local (${SLUGS.join(", ")}); esta prova não mexe nele.`);
  }
  author = await bootstrapAuthor(stack);
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/editor", name: "editor" });
  const { text, go, shot, evaluate, viewport, fill, clickText, clickLabel, waitText, waitFor, insertText, press, dialog } = b;
  await viewport(1280, 900, false);
  check("o autor entra pela tela", await loginThroughTheScreen(b, author));

  const markdownOf = async () => {
    await clickText("Markdown");
    await waitFor(`document.getElementById('body')?.tagName === 'TEXTAREA'`);
    return evaluate(`document.getElementById('body').value`);
  };
  const pressed = (label) => evaluate(`document.querySelector('[aria-label="${label}"]')?.getAttribute('aria-pressed')`);

  console.log("Editor visual: escrever de verdade");
  await go("/escrever", hasText("Editar"));
  await waitFor(`!!document.querySelector('[role=toolbar]') && !!document.getElementById('body')`);
  check("abre no modo visual, com a barra de formatação", await evaluate(`document.querySelector('[role=toolbar]')?.getAttribute('aria-label') === 'Formatação do texto'`));
  console.log("Faixa de dicas, cabeçalho e barra em uma linha, labels como campo");
  check("a faixa de dicas aparece no topo na primeira vez, com dicas verdadeiras", await evaluate(`(() => { const t = document.querySelector('[data-testid=editor-tips]'); const bar = document.querySelector("header[aria-label=Companheiro]"); const under = bar ? bar.getBoundingClientRect().bottom : 0; return !!t && Math.abs(t.getBoundingClientRect().top - under) < 4 && t.innerText.includes('Ctrl B') && t.innerText.includes('salva sozinho'); })()`));
  await fill("subject", "Labels como campo");
  await shot("10-faixa-de-dicas");
  check("o cabeçalho cabe em uma linha só (sem quebra de 'só autor' nem do estado)", await evaluate(`(() => { const h = document.querySelector('form > header'); return h.getBoundingClientRect().height < 60 && [...h.children].every((c) => c.getBoundingClientRect().height < 44) && h.scrollWidth <= h.clientWidth + 1; })()`));
  check("a barra de formatação é uma linha só", await evaluate(`(() => { const t = document.querySelector('[role=toolbar]'); const mids = [...t.children].map((c) => { const r = c.getBoundingClientRect(); return r.top + r.height / 2; }); return Math.max(...mids) - Math.min(...mids) <= 1.5 && t.getBoundingClientRect().height < 52; })()`));
  await evaluate(`document.getElementById('labels').focus()`);
  await insertText("notas, stack");
  await evaluate(`document.getElementById('subject').focus()`);
  check("labels: a vírgula e a saída do campo viram chips dentro do próprio campo", await evaluate(`(() => { const input = document.getElementById('labels'); const box = input.parentElement; const chips = [...box.querySelectorAll('span')].map((c) => c.firstChild?.textContent.trim()); return JSON.stringify(chips) === JSON.stringify(['notas', 'stack']) && box.getBoundingClientRect().height < 80 && input.value === ''; })()`));
  await shot("11-labels-como-campo");
  await evaluate(`document.querySelector('[aria-label="Remover a label notas"]').click()`);
  check("o × remove a label", await evaluate(`[...document.getElementById('labels').parentElement.querySelectorAll('span')].map((c) => c.firstChild?.textContent.trim()).join() === 'stack'`));
  await evaluate(`document.querySelector('[data-testid=editor-tips] button').click()`);
  check("'Entendi' fecha a faixa, e ela não volta ao recarregar", await (async () => { const gone = await evaluate(`!document.querySelector('[data-testid=editor-tips]')`); await go("/escrever", hasText("Editar")); return gone && (await evaluate(`!document.querySelector('[data-testid=editor-tips]')`)); })());
  await waitFor(`!!document.querySelector('[role=toolbar]') && !!document.getElementById('body')`);
  check("a área de escrita tem nome e é multilinha", await evaluate(`(() => { const e = document.getElementById('body'); return e.getAttribute('aria-label') === 'Texto do post' && e.getAttribute('aria-multiline') === 'true' && e.isContentEditable; })()`));
  await fill("subject", "Visual de verdade");
  await evaluate(`document.getElementById('body').focus()`);
  await insertText("Um parágrafo ");
  await clickLabel("Negrito");
  check("o Negrito fica pressionado depois de clicar", (await pressed("Negrito")) === "true");
  await insertText("em negrito");
  await clickLabel("Negrito");
  await insertText(" e depois normal.");
  await press("Enter");
  await insertText("Segunda linha de lista");
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.getAttribute('aria-label') === 'Lista com marcadores').click()`);
  check("a lista com marcadores fica pressionada", await waitFor(`document.querySelector('[aria-label="Lista com marcadores"]')?.getAttribute('aria-pressed') === 'true'`));
  await insertText(" e 5 > 3 & 2 < 4");
  await sleep(300);
  check("o texto aparece formatado na área visual", await evaluate(`(() => { const e = document.getElementById('body'); return !!e.querySelector('strong') && !!e.querySelector('ul li'); })()`));
  await shot("1-visual-formatado");

  console.log("Do visual para o Markdown: o que foi escrito vira Markdown");
  const markdown = await markdownOf();
  check("o negrito virou **…**", markdown.includes("**em negrito**"));
  check("a lista virou '- …'", /^- Segunda linha de lista/m.test(markdown));
  check("& < > foram gravados como digitados, não como &amp; &lt; &gt;", markdown.includes("5 > 3 & 2 < 4") && !/&(amp|lt|gt);/.test(markdown));
  await clickText("Prévia");
  await waitFor(`!!document.querySelector('[data-testid=preview]')`);
  check("a prévia mostra o mesmo texto renderizado", await evaluate(`!!document.querySelector('[data-testid=preview] strong') && !!document.querySelector('[data-testid=preview] li')`));
  await clickText("Markdown");
  await sleep(400); // the toggles animate their colour: capture once they are still
  await shot("2-markdown-da-edicao");
  await clickText("Editar");
  check("de volta ao visual, o texto continua lá", await waitFor(`document.getElementById('body')?.innerText.includes('em negrito')`));

  console.log("Markdown escrito no modo Markdown não se perde ao voltar para Editar");
  await clickText("Markdown");
  await waitFor(`document.getElementById('body')?.tagName === 'TEXTAREA'`);
  const current = await evaluate(`document.getElementById('body').value`);
  await fill("body", `${current}\n\nParágrafo escrito direto no Markdown.`);
  await sleep(300);
  await clickText("Editar");
  check("ao voltar para Editar, o parágrafo do Markdown está no editor visual", await waitFor(`document.getElementById('body')?.innerText.includes('Parágrafo escrito direto no Markdown.')`));

  console.log("Salvamento automático (rascunho)");
  const before = Date.now();
  check("antes de qualquer clique, nada foi gravado", row("visual-de-verdade") === undefined);
  check("o endereço acompanhou o assunto", (await evaluate(`document.getElementById('slug').value`)) === "visual-de-verdade");
  check("avisa que há alterações não salvas", await waitText("Alterações não salvas"));
  check("sozinho, o rascunho é salvo", await waitFor(`document.querySelector('[data-testid=save-status]')?.innerText.startsWith('Salvo automaticamente')`, 12_000));
  const auto = row("visual-de-verdade");
  check("D1: rascunho criado sem clicar em salvar", auto?.status === "draft" && Number(auto?.created_at) >= before - 1000);
  check("D1: o texto gravado é o Markdown do que foi escrito", String(auto?.body).includes("**em negrito**"));
  await evaluate(`document.getElementById('body').focus()`);
  await press("End");
  await insertText(" Mais um trecho depois do salvamento.");
  check("editar de novo: salva outra vez, no mesmo post", await waitFor(`document.querySelector('[data-testid=save-status]')?.innerText.startsWith('Salvo automaticamente')`, 12_000) && String(row("visual-de-verdade").body).includes("Mais um trecho") && withD1((db) => db.prepare("select count(*) c from post where slug = ?").get("visual-de-verdade").c) === 1);
  await shot("3-salvo-automaticamente");

  console.log("Um post no ar nunca é salvo sozinho");
  const id = row("visual-de-verdade").id;
  await go(`/escrever/${id}`, hasText("Detalhes do e-mail"));
  await clickText("Publicar");
  check("publicado pelo botão", await waitFor(`location.pathname === '/posts/visual-de-verdade'`));
  check("o site mostra '5 > 3 & 2 < 4', sem '&amp;'", await waitFor(`document.querySelector('main').innerText.includes('5 > 3 & 2 < 4')`) && !(await text()).includes("&amp;"));
  await go(`/escrever/${id}`, hasText("Detalhes do e-mail"));
  const live = row("visual-de-verdade").subject;
  await fill("subject", "Assunto editado e ainda não salvo");
  await sleep(4000);
  check("passados 4 s, o post no ar não mudou", row("visual-de-verdade").subject === live);
  check("a tela avisa que salvar atualiza o site", (await text()).includes("Este post está no ar: salve para atualizá-lo"));
  await shot("4-no-ar-nao-salva-sozinho");

  console.log("Aviso antes de descartar alterações");
  await clickText("Rascunhos");
  check("pergunta antes de sair", await waitText("Sair sem salvar?"));
  check("continua na mesma página", (await evaluate(`location.pathname`)) === `/escrever/${id}`);
  await shot("5-sair-sem-salvar");
  await clickText("Continuar editando");
  await sleep(500);
  check("'Continuar editando' fecha o aviso e mantém o texto", !(await text()).includes("Sair sem salvar?") && (await evaluate(`document.getElementById('subject').value`)) === "Assunto editado e ainda não salvo");
  await clickText("Rascunhos");
  await waitText("Sair sem salvar?");
  await clickText("Sair sem salvar");
  check("'Sair sem salvar' deixa a página", await waitFor(`location.pathname === '/rascunhos'`));
  check("e descarta mesmo: o D1 segue como estava", row("visual-de-verdade").subject === live);

  console.log("Regra de fidelidade: um texto que o visual não guarda");
  const lossy = "Antes.\n\n<!-- trecho comentado que o modo visual não preserva -->\n\nDepois.";
  await go("/escrever", hasText("Editar"));
  await fill("subject", "Com comentário");
  await clickText("Markdown");
  await waitFor(`document.getElementById('body')?.tagName === 'TEXTAREA'`);
  await fill("body", lossy);
  await clickText("Salvar rascunho");
  check("salva o rascunho com HTML", await waitFor(`location.pathname.startsWith('/escrever/')`));
  check("D1: o texto está byte a byte como foi escrito", row("com-comentario")?.body === lossy);
  const lossyId = row("com-comentario").id;
  await go(`/escrever/${lossyId}`, hasText("Detalhes do e-mail"));
  check("reaberto, o editor abre em Markdown e explica por quê", await waitFor(`document.getElementById('body')?.tagName === 'TEXTAREA'`) && (await text()).includes("não preserva"));
  check("o texto mostrado é o original", (await evaluate(`document.getElementById('body').value`)) === lossy);
  await clickText("Editar");
  await sleep(500);
  check("pedir o modo visual é recusado, com a razão na tela", (await text()).includes("Continue em Markdown") && (await evaluate(`document.getElementById('body')?.tagName === 'TEXTAREA'`)));
  await shot("6-regra-de-fidelidade");
  check("abrir e recusar não reescreveu nada no D1", row("com-comentario").body === lossy);

  console.log("Um post real do repositório que a regra mantém em Markdown");
  const real = withD1((db) => db.prepare("select id, body from post where slug = 'duas-chaves-ssh-github'").get());
  await go(`/escrever/${real.id}`, hasText("Detalhes do e-mail"));
  check("o post de SSH abre em Markdown (o visual quebraria um bloco de código)", await waitFor(`document.getElementById('body')?.tagName === 'TEXTAREA'`) && (await text()).includes("não preserva"));
  const visualReal = withD1((db) => db.prepare("select id from post where slug = 'sudoku'").get());
  await go(`/escrever/${visualReal.id}`, hasText("Detalhes do e-mail"));
  check("um post real sem perda (sudoku) abre no visual", await waitFor(`!!document.querySelector('[role=toolbar]')`));
  await shot("7-post-real-no-visual");

  console.log("Agente: a ponte do ui-sdk lê e opera o formulário");
  await go("/escrever", hasText("Editar"));
  await waitFor(`!!window.__uiAgent && !!document.querySelector('[role=toolbar]')`);
  const snapshot = await evaluate(`JSON.stringify(window.__uiAgent.snapshot().filter((e) => !e.offPage).map((e) => ({ c: e.component, l: e.label })))`);
  const entries = JSON.parse(snapshot);
  const labels = new Set(entries.map((entry) => entry.l));
  for (const label of ["Assunto", "Endereço (slug)", "Labels (separadas por vírgula)", "Modo de edição", "Negrito", "Tipo de bloco", "Link", "Salvar rascunho", "Publicar"]) {
    check(`o agente enxerga '${label}'`, labels.has(label));
  }
  check("todo controle visível ao agente tem nome", entries.every((entry) => Boolean(entry.l)));
  const act = (steps) => evaluate(`window.__uiAgent.act({ steps: ${JSON.stringify(steps)} }).then((r) => JSON.stringify({ ok: r.ok, error: r.error?.message }))`).then(JSON.parse);
  const set = await act([
    { ref: "Assunto", action: "setValue", args: ["Feito por agente"] },
    { ref: "Labels (separadas por vírgula)", action: "setValue", args: ["agente, ui-sdk"] },
    { ref: "Markdown", action: "setPressed", args: [true] },
  ]);
  check("o agente preenche assunto, labels e troca para Markdown", set.ok);
  await waitFor(`document.getElementById('body')?.tagName === 'TEXTAREA'`);
  const wrote = await act([{ ref: "Texto em Markdown", action: "setValue", args: ["# Escrito por um agente\n\nCom **ênfase**, pela ponte do ui-sdk."] }]);
  check("o agente escreve o texto pelo campo Markdown", wrote.ok);
  await clickText("Prévia");
  check("a prévia mostra o que o agente escreveu", await waitFor(`[...document.querySelectorAll('[data-testid=preview] h1')].some((h) => h.innerText === 'Escrito por um agente')`));
  const saved = await act([{ ref: "Salvar rascunho", action: "press" }]);
  check("o agente salva o rascunho", saved.ok);
  check("D1: as labels do agente (agente, ui-sdk) foram gravadas", await waitFor(`location.pathname.startsWith('/escrever/')`) && JSON.stringify(JSON.parse(row("feito-por-agente")?.labels ?? "[]").sort()) === JSON.stringify(["agente", "ui-sdk"]));
  check("D1: o rascunho existe com o texto do agente", await waitFor(`location.pathname.startsWith('/escrever/')`) && row("feito-por-agente")?.status === "draft" && String(row("feito-por-agente").body).includes("pela ponte do ui-sdk"));
  await shot("8-agente-escreveu");

  console.log("Agente: o que precisa de uma pessoa, pede a uma pessoa");
  await go(`/escrever/${row("feito-por-agente").id}`, hasText("Detalhes do e-mail"));
  await waitFor(`!!window.__uiAgent`);
  dialog.accept = false;
  dialog.messages.length = 0;
  const refused = await act([{ ref: "Publicar", action: "press" }]);
  check("sem a permissão da pessoa, publicar é recusado", !refused.ok);
  check("a pergunta mostrou o que o botão faz", dialog.messages.some((message) => message.includes("Publica o post no site")));
  check("D1: continua rascunho", row("feito-por-agente").status === "draft");
  dialog.accept = true;
  dialog.messages.length = 0;
  const allowed = await act([{ ref: "Publicar", action: "press" }]);
  check("com a permissão da pessoa, publica", allowed.ok);
  check("D1: publicado", await waitFor(`location.pathname === '/posts/feito-por-agente'`) && row("feito-por-agente").status === "published");

  console.log("Agente: atualizar um post que está no ar também pede permissão");
  await go(`/escrever/${row("feito-por-agente").id}`, hasText("Detalhes do e-mail"));
  await waitFor(`!!window.__uiAgent`);
  const liveSubject = row("feito-por-agente").subject;
  dialog.accept = false;
  dialog.messages.length = 0;
  const edit = await act([
    { ref: "Assunto", action: "setValue", args: ["Assunto trocado por um agente"] },
    { ref: "Salvar alterações", action: "press" },
  ]);
  check("sem permissão, salvar um post no ar é recusado", !edit.ok && dialog.messages.some((message) => message.includes("Atualiza o post que está no ar")));
  check("D1: o post no ar não mudou", row("feito-por-agente").subject === liveSubject);

  console.log("Menu de blocos ('/')");
  await viewport(1280, 900, false);
  await go("/escrever", hasText("Editar"));
  await waitFor(`!!document.querySelector('[role=toolbar]') && !!document.getElementById('body')`);
  const menu = (q) => evaluate(`(() => { const m = document.querySelector('[data-testid=slash-menu]'); return m ? [...m.querySelectorAll('[role=option]')].map((o) => o.innerText.replace(/\\s+/g, ' ').replace(' ↵', '').trim()) : null; })()`);
  await evaluate(`document.getElementById('body').focus()`);
  await insertText("texto e/ou outro");
  check("'/' no meio da frase não abre o menu", (await menu()) === null);
  await evaluate(`document.getElementById('body').focus()`);
  await press("Enter");
  await insertText("/");
  await waitFor(`!!document.querySelector('[data-testid=slash-menu]')`);
  const all = await menu();
  check("'/' no começo da linha lista todos os blocos", all.length === 9 && all.some((t) => t.startsWith("Tabela")) && all.some((t) => t.startsWith("Divisor")));
  check("o menu nomeia os blocos (role=listbox, itens com role=option)", await evaluate(`document.querySelector('[data-testid=slash-menu]').getAttribute('aria-label') === 'Blocos' && document.querySelectorAll('[data-testid=slash-menu] [role=option]').length === 9`));
  await shot("13-menu-de-blocos");
  await insertText("ta");
  await waitFor(`document.querySelectorAll('[data-testid=slash-menu] [role=option]').length === 1`);
  check("digitar filtra: '/ta' deixa só Tabela", (await menu()).join() === "Tabela · 3 × 3, com cabeçalho");
  await shot("14-menu-filtrado");
  await press("Enter");
  check("Enter insere a tabela e apaga o '/ta'", await waitFor(`document.querySelectorAll('#body table').length === 1 && !document.getElementById('body').innerText.includes('/ta') && !document.querySelector('[data-testid=slash-menu]')`));
  await evaluate(`document.getElementById('body').focus()`);
  await evaluate(`(() => { const e = document.getElementById('body'); const r = document.createRange(); r.selectNodeContents(e); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); })()`);
  await press("ArrowDown");
  await press("Enter");
  await insertText("/titulo");
  await waitFor(`document.querySelectorAll('[data-testid=slash-menu] [role=option]').length === 2`);
  await press("ArrowDown");
  await press("Enter");
  await insertText("Seção nova");
  check("setas escolhem e Enter insere: '/titulo' + ↓ vira título pequeno (h3)", await waitFor(`[...document.querySelectorAll('#body h3')].some((h) => h.innerText === 'Seção nova')`));
  await press("Enter");
  await insertText("/");
  await waitFor(`!!document.querySelector('[data-testid=slash-menu]')`);
  await press("Escape");
  check("Esc fecha o menu e deixa o '/' no texto", (await menu()) === null && await evaluate(`document.getElementById('body').innerText.includes('/')`));
  const md = await markdownOf();
  check("no Markdown: a tabela e o título pequeno saíram como Markdown comum", /\| *\| *\| *\|/.test(md) && md.includes("### Seção nova"));
  console.log("Só o autor logado tem o menu");
  const anon = await fetch(`${stack.webUrl}/escrever`, { redirect: "manual" });
  const anonBody = anon.status >= 300 && anon.status < 400 ? "" : await anon.text();
  check("sem login, /escrever não entrega o editor (redireciona ou nega)", (anon.status >= 300 && anon.status < 400) || (!anonBody.includes("Texto do post") && !anonBody.includes("Blocos")));
  // leave without the unsaved-changes prompt getting in the way of the next section
  await evaluate(`window.onbeforeunload = null`);
  // The section above leaves text in the form, so the editor asks "leave without saving?" (beforeunload). The next
  // sections open /escrever again: without accepting, the page never reloads and keeps the old text and Markdown mode.
  dialog.accept = true;

  console.log("Desktop estreito (1100 px)");
  await viewport(1100, 800, false);
  await go("/escrever", hasText("Editar"));
  await waitFor(`!!document.querySelector('[role=toolbar]')`);
  check("a 1100 px o cabeçalho também cabe em uma linha, com os botões à vista", await evaluate(`(() => { const h = document.querySelector('form > header'); const last = [...h.querySelectorAll('button')].at(-1).getBoundingClientRect(); return h.getBoundingClientRect().height < 60 && last.right <= document.documentElement.clientWidth; })()`));
  await shot("12-editor-1100px");

  console.log("Celular estreito (320 px)");
  await viewport(320, 640, true);
  // On a phone the Editar/Markdown/Prévia switch is not in the header; "Rascunho" is.
  await go("/escrever", hasText("Rascunho"));
  // The editor is a lazy chunk of 1.2 MB: on a cold dev server it can take longer than the default 15 s.
  await waitFor(`!!document.querySelector('[role=toolbar]')`, 60_000);
  check("o editor cabe em 320 px, sem rolagem horizontal", await b.noHScroll());
  const visibleBar = `[...document.querySelectorAll('[role=toolbar]')].find((t) => t.getBoundingClientRect().width > 0)`;
  check("a barra de formatação do celular fica no rodapé e cabe na tela", await evaluate(`(() => { const t = ${visibleBar}; const r = t.getBoundingClientRect(); return !!t && r.right <= innerWidth && Math.abs(r.bottom - innerHeight) < 2 && t.querySelectorAll('button').length === 7; })()`));
  check("o cabeçalho do celular é uma barra só: fechar, estado e Publicar", await evaluate(`(() => { const h = [...document.querySelectorAll('form > header')].find((x) => x.querySelector('a[aria-label="Fechar o editor"]')); if (!h || h.getBoundingClientRect().width === 0) { return false; } const t = h.innerText; return h.getBoundingClientRect().height < 70 && t.includes('Rascunho') && t.includes('Publicar'); })()`));
  check("o cabeçalho e o painel de detalhes do desktop não aparecem no celular", await evaluate(`[...document.querySelectorAll('form > header')].filter((h) => h.getBoundingClientRect().width > 0).length === 1 && document.querySelector('aside[aria-label="Detalhes do e-mail"]').getBoundingClientRect().width === 0`));
  await fill("subject", "Post no celular");
  await evaluate(`document.getElementById('body').focus()`);
  await insertText("Texto no celular");
  await evaluate(`(() => { const t = ${visibleBar}; t.querySelector('[aria-label=Negrito]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); t.querySelector('[aria-label=Negrito]').click(); })()`);
  check("Negrito na barra de baixo marca o botão como pressionado", await waitFor(`${visibleBar}.querySelector('[aria-label=Negrito]').getAttribute('aria-pressed') === 'true'`));
  await evaluate(`document.getElementById('labels-phone').focus()`);
  await insertText("celular, ui");
  await evaluate(`document.getElementById('subject').focus()`);
  check("as labels aparecem sob o título, com bolinha e ×", await evaluate(`[...document.querySelectorAll('button[aria-label^="Remover a label"]')].filter((b) => b.getBoundingClientRect().width > 0).length === 2`));
  await evaluate(`document.getElementById('body').focus()`);
  await evaluate(`${visibleBar}.querySelector('[aria-label="Inserir bloco"]').click()`);
  check("'+' abre o menu de blocos", await waitFor(`!!document.querySelector('[data-testid=slash-menu]')`));
  await press("Escape");
  await shot("9-editor-320px");
  await evaluate(`[...document.querySelectorAll('form > header button')].find((b) => b.innerText.trim() === 'Publicar').click()`);
  check("'Publicar' no celular pergunta antes: 'Publicar agora?' com o endereço", await waitFor(`!!document.querySelector('dialog[aria-label="Publicar agora?"][open]') && document.querySelector('dialog[aria-label="Publicar agora?"]').innerText.includes('/posts/post-no-celular')`));
  await shot("15-editor-publicar-celular");
  await evaluate(`[...document.querySelectorAll('dialog[aria-label="Publicar agora?"] button')].find((b) => b.innerText.trim() === 'Continuar editando').click()`);
  check("'Continuar editando' fecha a pergunta e nada foi publicado", await waitFor(`!document.querySelector('dialog[aria-label="Publicar agora?"][open]')`) && !withD1((db) => db.prepare("select 1 from post where slug = ? and status = 'published'").get("post-no-celular")));

  check("sem exceções não tratadas no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  withD1((db) => {
    for (const slug of SLUGS) {
      db.prepare("delete from post where slug = ? and created_at >= ?").run(slug, RUN_START);
    }
  });
  removeAuthor(author);
  await stack.stop();
}
