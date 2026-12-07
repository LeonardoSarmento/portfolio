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
  const { text, go, shot, evaluate, viewport, waitFor } = b;
  await viewport(1280, 800, false);

  const openForm = () => go("/contato", hasText("Nova mensagem"));
  const fill = (id, value) =>
    evaluate(`(() => {
      const el = document.getElementById('${id}');
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement;
      Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
  const submit = () => evaluate(`document.querySelector('button[type=submit]').click()`);
  const fillValid = async () => {
    for (const [id, value] of Object.entries(valid)) {
      await fill(id, value);
    }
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
  check("link Contato no cabeçalho", (await text()).includes("Contato"));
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
  check("o agente enxerga os quatro campos e o botão de envio", ["Seu nome", "Seu e-mail", "Assunto", "Mensagem", "Enviar (Ctrl+Enter)"].every((label) => names.includes(label)));
  b.dialog.accept = false;
  b.dialog.messages.length = 0;
  const sentBefore = messages().length;
  const refused = JSON.parse(await evaluate(`window.__uiAgent.act({ steps: [
    { ref: "Seu nome", action: "setValue", args: ["Agente"] },
    { ref: "Seu e-mail", action: "setValue", args: ["agente@example.com"] },
    { ref: "Assunto", action: "setValue", args: ["Teste de agente"] },
    { ref: "Mensagem", action: "setValue", args: ["Mensagem escrita por um agente, que não deve ser enviada sem permissão."] },
    { ref: "Enviar (Ctrl+Enter)", action: "press" },
  ] }).then((r) => JSON.stringify({ ok: r.ok, error: r.error?.message }))`));
  check("sem permissão, o envio é recusado", !refused.ok);
  check("a pergunta disse o que o botão faz", b.dialog.messages.some((message) => message.includes("Envia esta mensagem ao autor do site")));
  check("nada foi gravado no D1", messages().length === sentBefore);

  b.dialog.accept = true;
  b.dialog.messages.length = 0;
  const allowed = JSON.parse(await evaluate(`window.__uiAgent.act({ steps: [{ ref: "Enviar (Ctrl+Enter)", action: "press" }] }).then((r) => JSON.stringify({ ok: r.ok, error: r.error?.message }))`));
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

  check("sem exceções no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  await stack.stop();
}
