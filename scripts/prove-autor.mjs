#!/usr/bin/env node
// Proof for the author flow (docs: Padrões → Git e entrega → Como provar), against the REAL local
// stack (`alchemy dev`). The author account is created through the real sign-up route during a
// bootstrap window (ALLOW_SIGNUP=true for this run only), then everything is driven through the UI:
// sign in, write, preview, save a draft, publish, edit, unpublish, delete. What the server stored is
// read back from the local D1 file. Nothing is mocked, and the account and posts this run created
// are removed at the end (an account that already exists is never touched).
// Screenshots go to proof/autor/; open each PNG before claiming "done".
//
//   node scripts/prove-autor.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { authorEmail, bootstrapAuthor, removeAuthor } from "./lib/author.mjs";
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { startStack } from "./lib/stack.mjs";

authorEmail(); // fails early if the author's e-mail is not configured

const RUN_START = Date.now();
const SLUGS = ["meu-primeiro-rascunho-real", "publicado-direto"];

const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl} (cadastro aberto só nesta prova)`);

const row = (slug) => withD1((db) => db.prepare("select * from post where slug = ?").get(slug));
const posts = () => withD1((db) => db.prepare("select slug from post").all().map((r) => r.slug));
const publicList = async () => {
  const url = `${stack.serverUrl}/trpc/post.list?batch=1&input=${encodeURIComponent(JSON.stringify({ 0: { limit: 50 } }))}`;
  return (await (await fetch(url)).json())[0].result.data.items.map((p) => p.slug);
};
const publicStatus = async (slug) => (await fetch(`${stack.webUrl}/posts/${slug}`)).status;

let author;
let b;
try {
  if (SLUGS.some((slug) => row(slug))) {
    throw new Error(`Já existe um post com um destes endereços no D1 local (${SLUGS.join(", ")}); esta prova não mexe nele.`);
  }

  console.log("Bootstrap: a conta do autor pela rota real de cadastro");
  const other = await fetch(`${stack.serverUrl}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: stack.webUrl },
    body: JSON.stringify({ email: "visitante@example.com", password: "uma-senha-qualquer-1A", name: "Visitante" }),
  });
  check("mesmo com o cadastro aberto, outro e-mail é recusado", other.status === 400 && (await other.text()).includes("Sign-up unavailable"));
  author = await bootstrapAuthor(stack);
  check("o e-mail do autor cria a conta", Boolean(author.id));

  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/autor", name: "autor" });
  const { text, go, shot, evaluate, viewport, fill, clickText, waitText, waitFor, noHScroll } = b;
  await viewport(1280, 800, false);

  console.log("Sem sessão, as telas do autor mandam para o login");
  await go("/escrever", hasText("Esqueci a senha"));
  check("/escrever sem sessão redireciona para /login", (await evaluate(`location.pathname`)) === "/login");
  const anonymous = await fetch(`${stack.serverUrl}/trpc/post.adminList?batch=1&input=${encodeURIComponent(JSON.stringify({ 0: { limit: 50 } }))}`);
  check("a API do autor recusa quem não tem sessão (401)", anonymous.status === 401);

  console.log("Login pela tela");
  await fill("email", author.email);
  await fill("password", author.password);
  await evaluate(`document.querySelector('button[type=submit]').click()`);
  check("depois de entrar, abre o painel", await waitText("Olá, Autor"));
  check("a barra lateral mostra 'Rascunhos' ao autor", (await text()).includes("Rascunhos"));
  await shot("1-painel-logado");

  console.log("Rascunhos");
  await clickText("Rascunhos");
  check("lista os posts existentes com o status", await waitText("Publicado"));
  check("há o botão 'Escrever post'", (await text()).includes("Escrever post"));
  await shot("2-meus-posts");

  console.log("Rascunhos: menu de ações, ordem, período e temas");
  // `hold` keeps the button down for a moment before letting go, like a person does (a Select used to pick the item under the pointer then).
  const click = async (selector, hold = 0) => {
    const box = await evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) {
      if (type === "mouseReleased" && hold) { await new Promise((r) => setTimeout(r, hold)); }
      await b.send("Input.dispatchMouseEvent", { type, x: box[0], y: box[1], button: "left", buttons: type === "mousePressed" ? 1 : 0, clickCount: 1 });
    }
  };
  await click('button[aria-label="Ordem"]', 400);
  await new Promise((r) => setTimeout(r, 900));
  check("o Select de ordem abre e continua aberto", (await evaluate(`document.querySelectorAll('[role=option]').length`)) >= 3);
  await shot("2a-select-ordem-aberto");
  await b.press("Escape");
  const rightClick = await evaluate(`(() => {
    const row = document.querySelector('a[data-row]');
    const r = row.getBoundingClientRect();
    row.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: r.left + 40, clientY: r.top + 10 }));
    return true;
  })()`);
  check("o clique direito numa linha abre um menu flutuante", rightClick && (await waitFor(`!!document.querySelector('[role=menu]') && document.querySelector('[role=menu]').innerText.includes('Abrir no editor')`)));
  check("o menu não empurra botões para dentro da lista", (await evaluate(`document.querySelector('a[data-row]').closest('li').querySelectorAll('[role=group]').length`)) === 0);
  await shot("2b-menu-clique-direito");
  await b.press("Escape");
  await click('button[aria-label^="Mais ações para"]');
  check("o botão ⋯ abre o mesmo menu", await waitFor(`!!document.querySelector('[role=menu]') && document.querySelector('[role=menu]').innerText.includes('Excluir')`));
  await b.press("Escape");
  await click('button[aria-label^="Período"]');
  check("o filtro de período abre os atalhos e o calendário", await waitText("Selecione a data inicial e a data final."));
  await shot("2c-filtro-de-periodo");
  await b.press("Escape");
  await click('[data-slot=multi-checked-faceted] button');
  check("o filtro de temas é o de múltipla escolha", await waitFor(`document.body.innerText.includes('Visualizar somente selecionados')`));
  await shot("2d-filtro-de-temas");
  await b.press("Escape");

  console.log("Novo post: validação antes de salvar");
  await clickText("Escrever post");
  check("abre o editor", await waitFor(`!!document.getElementById('subject') && document.body.innerText.includes('Markdown')`));
  const before = posts().length;
  await evaluate(`document.querySelector('button[type=submit]').click()`);
  check("assunto vazio é apontado", await waitText("Informe o assunto"));
  check("o foco vai para o primeiro campo inválido", await evaluate(`document.activeElement?.id === 'subject'`));
  check("o erro está ligado ao campo (aria-describedby)", await evaluate(`document.getElementById('subject').getAttribute('aria-describedby') === 'subject-error'`));
  check("nada foi gravado", posts().length === before);

  console.log("Novo post: escrever com prévia ao vivo");
  await fill("subject", "Meu primeiro rascunho real");
  check("o erro do assunto some assim que ele é corrigido", !(await text()).includes("Informe o assunto"));
  check("o erro do endereço some quando o endereço é preenchido sozinho", !(await text()).includes("Informe o endereço"));
  check("o endereço acompanha o assunto", (await evaluate(`document.getElementById('slug').value`)) === "meu-primeiro-rascunho-real");
  await fill("labels", "Teste, Real, teste");
  await clickText("Markdown");
  check("o modo Markdown mostra a área de texto", await waitFor(`document.getElementById('body')?.tagName === 'TEXTAREA'`));
  await fill("body", "## Um título\n\nTexto com **negrito**, `código` e uma lista:\n\n- um\n- dois\n\n| a | b |\n| - | - |\n| 1 | 2 |\n");
  await sleep(500);
  await clickText("Prévia");
  await waitFor(`!!document.querySelector('[data-testid=preview]')`);
  check("a prévia renderiza título, negrito, código, lista e tabela", await evaluate(`(() => { const p = document.querySelector('[data-testid=preview]'); return !!p.querySelector('h2') && !!p.querySelector('strong') && !!p.querySelector('code') && p.querySelectorAll('li').length === 2 && !!p.querySelector('table'); })()`));
  await shot("3-editor-com-previa");

  console.log("Salvar rascunho");
  await clickText("Salvar rascunho");
  check("vai para a edição do post salvo", await waitFor(`location.pathname.startsWith('/escrever/')`));
  check("o status é Rascunho", await evaluate(`document.querySelector('[data-testid=status]').innerText === 'Rascunho'`));
  const draft = row("meu-primeiro-rascunho-real");
  check("gravado no D1 como rascunho, sem data de publicação", draft?.status === "draft" && draft?.published_at === null);
  check("labels normalizadas (minúsculas, sem repetir)", draft?.labels === '["teste","real"]');
  check("o rascunho não aparece na lista pública", !(await publicList()).includes("meu-primeiro-rascunho-real"));
  check("nem abre para o visitante (404)", (await publicStatus("meu-primeiro-rascunho-real")) === 404);
  await shot("4-rascunho-salvo");

  console.log("Endereço repetido");
  await clickText("Rascunhos");
  await waitText("Escrever post");
  await clickText("Escrever post");
  // The route swaps to a NEW editor: wait for it, or the text is typed into the old one and lost.
  await waitFor(`location.pathname === "/escrever"`);
  await waitFor(`!!document.getElementById("subject")`);
  await sleep(300);
  const totalBefore = posts().length;
  await fill("subject", "Outro assunto");
  await fill("slug", "wordle");
  await clickText("Salvar rascunho");
  check("o conflito de endereço é explicado", await waitText("Esse endereço já está em uso"));
  check("o foco vai para o endereço", await evaluate(`document.activeElement?.id === 'slug'`));
  check("o post em conflito não foi criado", posts().length === totalBefore);
  await shot("5-endereco-repetido");

  console.log("Publicar");
  // Real mouse clicks earlier give the page user activation, so leaving the dirty editor asks "sair sem salvar": accept it.
  b.dialog.accept = true;
  await go("/rascunhos", hasText("Meu primeiro rascunho real"));
  b.dialog.accept = false;
  await clickText("Meu primeiro rascunho real");
  await waitFor(`location.pathname.startsWith('/escrever/')`);
  await waitFor(`!!document.getElementById('subject')`);
  await clickText("Publicar");
  check("depois de publicar, abre o post para o leitor em /posts/<endereço>", await waitFor(`location.pathname === '/posts/meu-primeiro-rascunho-real'`));
  check("a página do leitor mostra o texto publicado", await waitFor(`!!document.querySelector('main h1') && document.querySelector('main h1').innerText === 'Meu primeiro rascunho real'`));
  const published = row("meu-primeiro-rascunho-real");
  check("D1: publicado, com data de publicação", published?.status === "published" && Number(published?.published_at) > 0);
  check("agora aparece na lista pública", (await publicList()).includes("meu-primeiro-rascunho-real"));
  check("e abre para o visitante (200)", (await publicStatus("meu-primeiro-rascunho-real")) === 200);
  check("a lista de e-mails do site já mostra o novo post", (await text()).includes("Meu primeiro rascunho real"));
  await shot("6-publicado");

  console.log("Editar um post publicado");
  const id = published.id;
  await go(`/escrever/${id}`, hasText("Salvar alterações"));
  check("o status é Publicado e o botão é 'Salvar alterações'", (await evaluate(`document.querySelector('[data-testid=status]').innerText`)) === "Publicado" && (await text()).includes("Salvar alterações"));
  await fill("slug", "outro-endereco");
  check("trocar o endereço de um post publicado avisa que os links quebram", await waitText("quebra os links já compartilhados"));
  await fill("slug", "meu-primeiro-rascunho-real");
  check("voltando ao endereço original o aviso some", !(await text()).includes("quebra os links já compartilhados"));
  await fill("subject", "Meu primeiro post publicado");
  await clickText("Salvar alterações");
  await waitText("Alterações salvas");
  const edited = await (await fetch(`${stack.serverUrl}/trpc/post.bySlug?batch=1&input=${encodeURIComponent(JSON.stringify({ 0: { slug: "meu-primeiro-rascunho-real" } }))}`)).json();
  check("a edição aparece na API pública", edited[0].result.data.subject === "Meu primeiro post publicado");
  check("a data da primeira publicação foi mantida", Number(row("meu-primeiro-rascunho-real").published_at) === Number(published.published_at));
  await shot("7-editado");

  console.log("Despublicar");
  await clickText("Despublicar");
  check("o post volta a rascunho", await waitText("Post voltou a ser rascunho"));
  check("D1: rascunho de novo", row("meu-primeiro-rascunho-real").status === "draft");
  check("some da lista pública e vira 404", !(await publicList()).includes("meu-primeiro-rascunho-real") && (await publicStatus("meu-primeiro-rascunho-real")) === 404);
  check("a insígnia de status mudou sem sair da página", await evaluate(`document.querySelector('[data-testid=status]').innerText === 'Rascunho'`));

  console.log("Excluir (duas etapas)");
  await clickText("Excluir post");
  check("pede confirmação antes de apagar", (await text()).includes("Confirmar exclusão"));
  check("nada foi apagado ainda", row("meu-primeiro-rascunho-real") !== undefined);
  await shot("8-confirmar-exclusao");
  const deleteStart = Date.now();
  await clickText("Confirmar exclusão");
  check("volta para a lista de posts", await waitFor(`location.pathname === '/rascunhos'`));
  check("a exclusão termina rápido (sem esperar tentativas repetidas)", Date.now() - deleteStart < 3000);
  check("a lista não mostra o post excluído", !(await text()).includes("Meu primeiro post publicado"));
  check("D1: o post foi removido", row("meu-primeiro-rascunho-real") === undefined);

  console.log("Publicar direto de um post novo");
  await go("/escrever", hasText("Markdown"));
  await fill("subject", "Publicado direto");
  await fill("slug", "publicado-direto");
  await clickText("Markdown");
  await waitFor(`document.getElementById('body')?.tagName === 'TEXTAREA'`);
  await fill("body", "Texto publicado sem passar pelo rascunho.");
  await clickText("Publicar");
  check("abre o post publicado para o leitor", await waitFor(`location.pathname === '/posts/publicado-direto'`));
  check("D1: criado uma vez e publicado", posts().filter((slug) => slug === "publicado-direto").length === 1 && row("publicado-direto").status === "published");

  console.log("Celular");
  await viewport(390, 844, true);
  // The phone editor (boards 29 and 30) has no Editar/Markdown/Prévia switch: a bar with close, state and Publicar, the text, and the formatting bar at the bottom.
  await go("/escrever", hasText("Rascunho"));
  await waitFor(`!!document.querySelector('[role=toolbar]')`, 60_000);
  check("no celular a barra do topo tem fechar, o estado e Publicar, sem rolagem horizontal", await evaluate(`(() => { const h = [...document.querySelectorAll('form > header')].find((x) => x.querySelector('a[aria-label="Fechar o editor"]')); return !!h && h.getBoundingClientRect().right <= document.documentElement.clientWidth && [...h.querySelectorAll('button')].some((b) => b.innerText.trim() === 'Publicar'); })()`) && (await noHScroll()));
  check("a barra de formatação do celular cabe na tela", await evaluate(`(() => { const t = [...document.querySelectorAll('[role=toolbar]')].find((x) => x.getBoundingClientRect().width > 0); return !!t && t.getBoundingClientRect().right <= document.documentElement.clientWidth; })()`));
  check("a capa e os anexos estão sob o texto, no celular", await waitFor(`!!document.querySelector('[data-testid=phone-attachments]')`));
  await shot("9-editor-celular");

  console.log("Sair");
  await viewport(1280, 800, false);
  await b.clearCookies();
  await go("/escrever", hasText("Esqueci a senha"));
  check("sem a sessão, o editor não abre", (await evaluate(`location.pathname`)) === "/login");

  check("sem exceções no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  // Remove only what this run created: its posts and the author account it signed up.
  withD1((db) => {
    // Only posts with this run's slugs that were created after it started.
    for (const slug of SLUGS) {
      db.prepare("delete from post where slug = ? and created_at >= ?").run(slug, RUN_START);
    }
  });
  removeAuthor(author);
  await stack.stop();
}
