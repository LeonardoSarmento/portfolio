#!/usr/bin/env node
// Proof for the contact flow (docs: Padrões → Git e entrega → Como provar), against the REAL local
// stack (`alchemy dev`: server Worker + web + local D1). Nothing is mocked: messages are checked in
// the D1 file the server wrote to, and the send limit is hit with real sends.
// Screenshots go to proof/contato/; open each PNG before claiming "done".
//
//   node scripts/prove-contato.mjs          (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { withD1 } from "./lib/d1.mjs";
import { startStack } from "./lib/stack.mjs";

const valid = {
  name: "Ana Souza",
  email: "ana@example.com",
  subject: "Vamos conversar?",
  body: "Gostei do seu trabalho e queria conversar sobre um projeto.",
};

const stack = await startStack();
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
// Start from an empty inbox so the run does not depend on the previous one (and the hourly limit).
withD1((db) => db.exec("delete from message"));
const messages = () => withD1((db) => db.prepare("select * from message order by created_at").all());

let b;
try {
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/contato", name: "contato" });
  const { text, go, shot, evaluate, viewport, waitFor, send, press } = b;
  await viewport(1280, 800, false);

  const DIALOG = 'dialog[aria-label="Nova mensagem"]';
  const isOpen = () => evaluate(`!!document.querySelector('${DIALOG}[open]')`);
  const path = () => evaluate("location.pathname");
  /** A real key press, like the shortcuts proof: C opens the sheet from any screen. */
  const pressC = async () => {
    for (const type of ["keyDown", "keyUp"]) {
      await send("Input.dispatchKeyEvent", { type, key: "c", code: "KeyC", windowsVirtualKeyCode: 67, text: type === "keyDown" ? "c" : undefined });
    }
  };
  const openForm = async () => {
    await go("/posts", hasText("Caixa de entrada"));
    await pressC();
    await waitFor(`!!document.querySelector('${DIALOG}[open]')`);
  };
  const fill = (id, value) =>
    evaluate(`(() => {
      const el = document.getElementById('${id}');
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement;
      Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
  const submit = () => evaluate(`document.querySelector('button[type=submit]').click()`);
  const fillValid = async () => {
    // The design has one "De" field: name and e-mail go in together.
    await fill("from", `${valid.name} <${valid.email}>`);
    await fill("subject", valid.subject);
    await fill("body", valid.body);
  };
  const waitText = async (t, ms = 15_000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if ((await text()).includes(t)) {
        return true;
      }
      await sleep(250);
    }
    return false;
  };
  const sendThroughApi = (i) =>
    fetch(`${stack.serverUrl}/trpc/contact.send`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: stack.webUrl },
      body: JSON.stringify({ ...valid, subject: `Mensagem ${i}` }),
    });

  console.log("1. Formulário vazio");
  await openForm();
  check("título 'Nova mensagem'", (await text()).includes("Nova mensagem"));
  check("o sheet abre sobre a caixa de entrada, sem trocar de página", (await path()) === "/posts");
  await shot("1-formulario");

  console.log("2. Enviar vazio mostra erros por campo e não chega ao servidor");
  await submit();
  check("erros de validação visíveis", await waitText("Informe seu nome"));
  check("e-mail inválido apontado", (await text()).includes("E-mail inválido"));
  check("nada foi gravado no banco", messages().length === 0);
  await shot("2-erros-de-validacao");

  console.log("3. Envio com sucesso (grava no D1 local)");
  await openForm();
  await fillValid();
  await submit();
  check("tela 'Mensagem enviada'", await waitText("Mensagem enviada"));
  const stored = messages();
  check("exatamente 1 mensagem gravada com os dados", stored.length === 1 && stored[0].email === valid.email && stored[0].subject === valid.subject);
  check("guardou o hash do cliente, nunca o IP", /^[0-9a-f]{16,}$/i.test(String(stored[0]?.client_hash)) && !String(stored[0]?.client_hash).includes("127.0.0.1"));
  await shot("3-mensagem-enviada");

  console.log("4. Agente: enviar a mensagem pede permissão a uma pessoa");
  await openForm();
  await waitFor(`!!window.__uiAgent`);
  const names = JSON.parse(await evaluate(`JSON.stringify(window.__uiAgent.snapshot().filter((e) => !e.offPage).map((e) => e.label))`));
  check("o agente enxerga os campos e o botão de envio", ["De", "Assunto", "Mensagem", "Enviar"].every((label) => names.includes(label)));
  b.dialog.accept = false;
  b.dialog.messages.length = 0;
  const sentBefore = messages().length;
  const refused = JSON.parse(await evaluate(`window.__uiAgent.act({ steps: [
    { ref: "De", action: "setValue", args: ["Agente <agente@example.com>"] },
    { ref: "Assunto", action: "setValue", args: ["Teste de agente"] },
    { ref: "Mensagem", action: "setValue", args: ["Mensagem escrita por um agente, que não deve ser enviada sem permissão."] },
    { ref: "Enviar", action: "press" },
  ] }).then((r) => JSON.stringify({ ok: r.ok, error: r.error?.message }))`));
  check("sem permissão, o envio é recusado", !refused.ok);
  check("a pergunta disse o que o botão faz", b.dialog.messages.some((message) => message.includes("Envia esta mensagem ao autor do site")));
  check("nada foi gravado no D1", messages().length === sentBefore);

  b.dialog.accept = true;
  b.dialog.messages.length = 0;
  const allowed = JSON.parse(await evaluate(`window.__uiAgent.act({ steps: [{ ref: "Enviar", action: "press" }] }).then((r) => JSON.stringify({ ok: r.ok, error: r.error?.message }))`));
  check("com a permissão da pessoa, o envio acontece", allowed.ok);
  check("a tela mostra a mensagem enviada", await waitText("Mensagem enviada"));
  const sentByAgent = messages().at(-1);
  check("D1: a mensagem do agente chegou com os valores que ele preencheu", messages().length === sentBefore + 1 && sentByAgent?.email === "agente@example.com" && sentByAgent?.subject === "Teste de agente" && sentByAgent?.body.includes("escrita por um agente"));

  console.log("5. Limite de envios (real): o texto digitado é preservado");
  for (let i = 3; i <= 5; i += 1) {
    const response = await sendThroughApi(i);
    check(`envio ${i} de 5 aceito pelo servidor`, response.status === 200);
  }
  check("o banco tem 5 mensagens", messages().length === 5);
  await openForm();
  await fillValid();
  await submit();
  check("aviso de limite visível", await waitText("Muitas mensagens"));
  const afterLimit = await text();
  check("campos preservados", (await evaluate(`document.getElementById('body').value`)).includes("Gostei do seu trabalho"));
  check("não mostrou 'Mensagem enviada'", !afterLimit.includes("Mensagem enviada"));
  check("a 6ª mensagem não foi gravada", messages().length === 5);
  await shot("5-limite-de-envios");

  console.log("6. Celular");
  await viewport(390, 844, true);
  await openForm();
  check("sem rolagem horizontal", await b.noHScroll());
  await shot("6-formulario-celular");

  console.log("7. O sheet abre em qualquer tela e fecha de três jeitos");
  await viewport(1280, 800, false);
  await go("/posts", hasText("Caixa de entrada"));
  const slug = await evaluate(`document.querySelector('a[href^="/posts/"]').getAttribute('href').split('?')[0].split('/')[2]`);
  const screens = [["Sobre", "/", "Trajetória"], ["um post", `/posts/${slug}`, "Caixa de entrada"], ["Projetos", "/projetos", "Projetos"], ["Contato", "/contato", "Vamos conversar?"]];
  for (const [name, route, ready] of screens) {
    await go(route, hasText(ready));
    await pressC();
    check(`${name}: C abre o sheet e a tela de trás fica onde está`, (await waitFor(`!!document.querySelector('${DIALOG}[open]')`)) && (await path()) === route);
    await evaluate(`document.querySelector('${DIALOG} button[aria-label="Fechar"]').click()`);
    check(`${name}: o botão X fecha`, await waitFor(`!document.querySelector('${DIALOG}[open]')`));
  }
  await go("/posts", hasText("Caixa de entrada"));
  await pressC();
  await waitFor(`!!document.querySelector('${DIALOG}[open]')`);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 120, y: 120, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 120, y: 120, button: "left", clickCount: 1 });
  check("um clique fora do sheet fecha", await waitFor(`!document.querySelector('${DIALOG}[open]')`));
  await pressC();
  await waitFor(`!!document.querySelector('${DIALOG}[open]')`);
  await evaluate(`document.getElementById('subject').focus()`);
  await press("Escape");
  check("Esc fecha com o foco num campo do sheet", await waitFor(`!document.querySelector('${DIALOG}[open]')`) && (await path()) === "/posts");
  await pressC();
  await waitFor(`!!document.querySelector('${DIALOG}[open]')`);
  await evaluate(`document.activeElement?.blur(); document.querySelector('${DIALOG} [aria-label="Fechar"]').blur()`);
  await press("Escape");
  check("Esc fecha também sem foco em campo nenhum", await waitFor(`!document.querySelector('${DIALOG}[open]')`));
  check("depois de fechar, a página de trás responde (nada travado)", await evaluate(`(() => { const a = document.querySelector('a[href="/projetos"]'); return !!a && document.elementFromPoint(a.getBoundingClientRect().x + 4, a.getBoundingClientRect().y + 4) !== null; })()`));

  console.log("8. Responder e a busca abrem o mesmo sheet");
  await go(`/posts/${slug}`, hasText("Responder"));
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Responder').click()`);
  check("Responder, no post, abre o sheet sem sair do post", (await waitFor(`!!document.querySelector('${DIALOG}[open]')`)) && (await path()) === `/posts/${slug}`);
  await shot("7-sheet-sobre-o-post");
  await press("Escape");
  await waitFor(`!document.querySelector('${DIALOG}[open]')`);
  await go("/posts", hasText("Caixa de entrada"));
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.innerText.includes('Buscar em tudo')).click()`);
  await sleep(500);
  await b.insertText("zzzxqkw");
  check("a busca sem resultado oferece sugerir o tema", await waitFor(`[...document.querySelectorAll('button')].some((x) => x.innerText.includes('Sugerir este tema ao autor'))`));
  await evaluate(`[...document.querySelectorAll('button')].find((x) => x.innerText.includes('Sugerir este tema ao autor')).click()`);
  check("Sugerir o tema abre o sheet com o assunto preenchido", (await waitFor(`!!document.querySelector('${DIALOG}[open]')`)) && (await evaluate(`document.getElementById('subject').value`)) === "Sugestão de tema: zzzxqkw");
  await shot("8-sheet-com-assunto-sugerido");
  await press("Escape");

  console.log("10. O sheet é redimensionável (desktop)");
  await viewport(1280, 800, false);
  await go("/posts", hasText("Caixa de entrada"));
  await evaluate("localStorage.removeItem('contact-size')");
  await go("/posts", hasText("Caixa de entrada"));
  await pressC();
  await waitFor(`!!document.querySelector('${DIALOG}[open]')`);
  const box = () => evaluate(`(() => { const r = document.querySelector('${DIALOG}').getBoundingClientRect(); const t = document.getElementById('body').getBoundingClientRect(); return JSON.stringify({ w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), th: Math.round(t.height) }); })()`).then(JSON.parse);
  const handle = () => evaluate(`(() => { const r = document.querySelector('${DIALOG} [role=separator]').getBoundingClientRect(); return JSON.stringify({ x: r.left + 6, y: r.top + 6 }); })()`).then(JSON.parse);
  const before = await box();
  check("a janela abre com a largura padrão (560 px) e há uma alça para redimensionar", before.w === 560 && (await evaluate(`!!document.querySelector('${DIALOG} [role=separator][aria-label="Redimensionar a mensagem"]')`)));
  const drag = async (dx, dy) => {
    const h = await handle();
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: h.x, y: h.y });
    await send("Input.dispatchMouseEvent", { type: "mousePressed", x: h.x, y: h.y, button: "left", clickCount: 1 });
    for (const k of [0.25, 0.5, 0.75, 1]) {
      await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: h.x + dx * k, y: h.y + dy * k, button: "left", buttons: 1 });
    }
    await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: h.x + dx, y: h.y + dy, button: "left", clickCount: 1 });
    await sleep(200);
  };
  await drag(-140, -90);
  const bigger = await box();
  check("arrastar a alça para cima e para a esquerda aumenta a janela (largura e altura)", Math.abs(bigger.w - (before.w + 140)) <= 2 && Math.abs(bigger.h - (before.h + 90)) <= 2);
  check("o campo da mensagem cresce junto com a janela", bigger.th > before.th + 60);
  check("a janela continua colada no canto de baixo à direita e dentro da tela", bigger.r === before.r && bigger.b === before.b && bigger.l >= 0 && bigger.t >= 0);
  await shot("12-sheet-maior");
  await drag(900, 700);
  const small = await box();
  check("encolher demais para no tamanho mínimo (420 × 400)", small.w === 420 && small.h >= 400 && small.h <= 402);
  await drag(-2000, -2000);
  const huge = await box();
  check("crescer demais para antes de sair da tela", huge.l >= 0 && huge.t >= 0 && huge.r === before.r);
  await shot("13-sheet-no-maximo");
  await evaluate(`document.querySelector('${DIALOG} [role=separator]').focus()`);
  const w0 = (await box()).w;
  await press("ArrowRight");
  check("pelo teclado, a seta para a direita encolhe 24 px", (await box()).w === w0 - 24);
  await press("ArrowLeft");
  check("e a seta para a esquerda cresce 24 px", (await box()).w === w0);
  await press("Escape");
  await waitFor(`!document.querySelector('${DIALOG}[open]')`);
  await go("/posts", hasText("Caixa de entrada"));
  await pressC();
  await waitFor(`!!document.querySelector('${DIALOG}[open]')`);
  check("o tamanho escolhido é lembrado na próxima visita", (await box()).w === w0);
  await evaluate(`(() => { const el = document.querySelector('${DIALOG} [role=separator]'); el.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); })()`);
  await sleep(200);
  const reset = await box();
  check("duplo clique na alça restaura o tamanho padrão", reset.w === 560);
  await press("Escape");
  await viewport(390, 844, true);
  await go("/posts", hasText("Caixa de entrada"));
  await pressC();
  await waitFor(`!!document.querySelector('${DIALOG}[open]')`);
  check("no celular não há alça e o sheet ocupa a largura toda", await evaluate(`getComputedStyle(document.querySelector('${DIALOG} [role=separator]')).display === 'none' && Math.round(document.querySelector('${DIALOG}').getBoundingClientRect().width) === innerWidth`));
  await shot("14-sheet-celular");
  await press("Escape");
  await viewport(1280, 800, false);

  console.log("9. A rota Contato é uma tela própria");
  await go("/contato", hasText("Vamos conversar?"));
  check("é uma página própria: sem a caixa de entrada atrás e sem o sheet aberto", await evaluate(`!!document.querySelector('[data-testid=contact-page]') && !document.querySelector('section[aria-label="Lista de posts"]') && !document.querySelector('${DIALOG}[open]')`));
  check("tem as quatro mídias sociais, com endereços reais e rel seguro", await evaluate(`(() => { const l = [...document.querySelectorAll('section[aria-label="Mídias sociais"] a')]; const ok = (n, rx) => l.some((a) => a.innerText.includes(n) && rx.test(a.href)); return l.length === 4 && ok('Instagram', /instagram\.com/) && ok('LinkedIn', /linkedin\.com/) && ok('GitHub', /github\.com/) && ok('Gmail', /^mailto:/) && l.filter((a) => a.target === '_blank').every((a) => /noopener/.test(a.rel)); })()`));
  check("o texto antigo de janela sobre a caixa de entrada não existe mais", await evaluate(`!document.body.innerText.includes('Selecione um e-mail para ler')`));
  await shot("9-pagina-contato");
  await evaluate(`[...document.querySelectorAll('[data-testid=contact-page] button')].find((x) => x.innerText.trim() === 'Escrever mensagem').click()`);
  check("“Escrever mensagem” abre o sheet sobre a própria página de Contato", (await waitFor(`!!document.querySelector('${DIALOG}[open]')`)) && (await path()) === "/contato");
  await shot("10-contato-com-sheet");
  await press("Escape");
  await viewport(390, 844, true);
  await go("/contato", hasText("Vamos conversar?"));
  check("a página de Contato cabe no celular, sem rolagem horizontal", await b.noHScroll());
  await shot("11-contato-celular");

  check("sem exceções no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  await stack.stop();
}
