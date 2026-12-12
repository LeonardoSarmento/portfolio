#!/usr/bin/env node
// Proof for the author's settings screen (/configuracoes), against the REAL local stack: the author signs in
// through the login screen, changes the profile (the About page shows it), sends a portrait through the cropper
// (it is stored in R2 and drawn at every place that shows the author), changes and restores the companion, and
// a visitor cannot open the screen. Everything is put back at the end. Screenshots go to proof/configuracoes/;
// open each PNG before claiming "done".
//
//   node scripts/prove-configuracoes.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { setTimeout as sleep } from "node:timers/promises";

import { authorEmail, bootstrapAuthor, loginThroughTheScreen, removeAuthor } from "./lib/author.mjs";
import { withD1 } from "./lib/d1.mjs";
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

authorEmail();
const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
let author;
let b;
let visitor;
try {
  author = await bootstrapAuthor(stack);
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/configuracoes", name: "configuracoes" });
  const { go, shot, evaluate, viewport, fill, send, waitText, text } = b;
  await viewport(1360, 1000, false);
  check("o autor entra pela tela de login", await loginThroughTheScreen(b, author));

  console.log("A tela");
  await go("/configuracoes", hasText("Configurações"));
  for (const name of ["Foto", "Companheiro", "Perfil"]) {
    check(`tem a seção ${name}`, await evaluate(`!!document.querySelector('section[aria-label="${name}"], form[aria-label="${name}"]')`));
  }
  check("a barra lateral marca Configurações como a página atual", await evaluate(`document.querySelector('aside a[aria-label="Configurações"]')?.getAttribute('aria-current') === 'page'`));
  check("sem rolagem horizontal", await b.noHScroll());
  await shot("1-configuracoes");

  console.log("Perfil");
  await fill("profile-name", "Leo Teste");
  await fill("profile-city", "Serra, ES");
  check("a mudança liga o botão de salvar", await evaluate(`!document.querySelector('form[aria-label="Perfil"] button[type=submit]').disabled`));
  await evaluate(`document.querySelector('form[aria-label="Perfil"] button[type=submit]').click()`);
  check("avisa que o perfil foi salvo", await waitText("Perfil salvo"));
  await go("/", hasText("Leo Teste"));
  const about = await text();
  check("o Sobre mostra o novo nome e a nova cidade", about.includes("Leo Teste") && about.includes("Serra, ES"));
  await go("/curriculo", hasText("Currículo"));
  check("o currículo é montado com o novo nome", await waitText("Leo Teste"));
  await go("/configuracoes", hasText("Configurações"));
  await fill("profile-name", "Leonardo Sarmento");
  await fill("profile-city", "Vitória, ES");
  await evaluate(`document.querySelector('form[aria-label="Perfil"] button[type=submit]').click()`);
  await waitText("Perfil salvo");
  check("voltar ao texto padrão remove a mudança guardada", JSON.stringify(withD1((db) => db.prepare("select profile from site_settings where id = 'site'").get()?.profile ?? "{}")) === JSON.stringify("{}"));

  console.log("Foto");
  await go("/configuracoes", hasText("Foto"));
  const doc = await send("DOM.getDocument", {});
  const input = await send("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: 'section[aria-label="Foto"] input[type=file]' });
  await send("DOM.setFileInputFiles", { nodeId: input.result.nodeId, files: [`${process.cwd()}/apps/web/src/assets/leonardo.jpg`.replaceAll("/", "\\")] });
  check("o recortador abre com a foto escolhida", await b.waitFor(`!!document.querySelector('[role=application]')`));
  await sleep(500);
  const before = await evaluate(`document.querySelector('[role=application] img').style.transform`);
  await evaluate(`(() => { const r = document.querySelector('input[type=range]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(r, '2'); r.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await sleep(300);
  check("o zoom muda o enquadramento", (await evaluate(`document.querySelector('[role=application] img').style.transform`)) !== before);
  await shot("2-recortador");
  await evaluate(`[...document.querySelectorAll('section[aria-label="Foto"] button')].find((x) => x.textContent.includes('Salvar foto')).click()`);
  check("avisa que a foto foi atualizada", await waitText("Foto atualizada"));
  const stored = withD1((db) => db.prepare("select avatar_key from site_settings where id = 'site'").get());
  check("a foto foi guardada (chave no banco)", Boolean(stored?.avatar_key));
  await go("/", hasText("Leonardo Sarmento"));
  const heroSrc = await evaluate(`document.querySelector('[data-testid=about-cover] img')?.getAttribute('src') ?? ''`);
  check("o Sobre usa a foto enviada (do servidor, não a do site)", heroSrc.includes("/attachments/"));
  const served = await evaluate(`fetch(${JSON.stringify("")} + document.querySelector('[data-testid=about-cover] img').src).then((r) => r.status + ' ' + r.headers.get('content-type'))`);
  check("o arquivo é servido como imagem", served.startsWith("200 image/jpeg"));
  await shot("3-sobre-com-a-foto");
  await go("/configuracoes", hasText("Foto"));
  await evaluate(`[...document.querySelectorAll('section[aria-label="Foto"] button')].find((x) => x.textContent.includes('foto padrão')).click()`);
  check("voltar à foto padrão", await waitText("Voltou a foto padrão"));

  console.log("Companheiro");
  await go("/configuracoes", hasText("Companheiro"));
  check("o gato é o desenho escolhido por padrão", await evaluate(`document.querySelector('[role=radio][aria-checked=true]')?.textContent.trim() === 'Cat'`));
  await evaluate(`[...document.querySelectorAll('[role=radio]')].find((x) => x.textContent.trim() === 'Mug').click()`);
  await sleep(300);
  await evaluate(`[...document.querySelectorAll('section[aria-label="Companheiro"] button')].find((x) => x.textContent.includes('Salvar companheiro')).click()`);
  check("avisa que o companheiro foi salvo", await waitText("Companheiro salvo"));
  check("o desenho escolhido fica guardado", JSON.stringify(withD1((db) => db.prepare("select companion from site_settings where id = 'site'").get()?.companion ?? "")).includes("mug"));
  await shot("4-companheiro");
  await evaluate(`[...document.querySelectorAll('section[aria-label="Companheiro"] button')].find((x) => x.textContent.includes('Voltar ao gato')).click()`);
  check("voltar ao gato", await waitText("Voltou o gato"));
  await evaluate(`[...document.querySelectorAll('section[aria-label="Companheiro"] button')].find((x) => x.textContent.includes('desenho próprio')).click()`);
  await evaluate(`(() => { const t = document.querySelector('textarea[aria-label="Definição do avatar em JSON"]'); const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(t, '{"version":1,"id":"x","name":"X","body":{"path":"M5 5<script>"},"eyes":{"x":50,"y":40,"spacing":10,"scale":1}}'); t.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await evaluate(`[...document.querySelectorAll('section[aria-label="Companheiro"] button')].find((x) => x.textContent.includes('Ver este desenho')).click()`);
  await sleep(300);
  check("um desenho inválido é recusado com a explicação", await evaluate(`!!document.querySelector('section[aria-label="Companheiro"] [role=alert]')`));

  console.log("Visitante");
  visitor = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/configuracoes", name: "visitante" });
  await visitor.go("/configuracoes", () => true).catch(() => {});
  await sleep(1500);
  check("um visitante não vê as configurações", !(await visitor.evaluate(`document.body.innerText.includes('Salvar perfil')`)));
  const anonymous = await fetch(`${stack.serverUrl}/trpc/settings.get?batch=1&input=${encodeURIComponent(JSON.stringify({ 0: null }))}`, { headers: { origin: stack.webUrl } });
  check("mas a leitura pública funciona (o site desenha o gato e a foto)", anonymous.status === 200);

  check("sem avisos de hidratação nem de propriedades inválidas do React", !b.consoleMessages.some((message) => /hydrat|did not match|invalid|empty string was passed/i.test(message)));
  check("sem exceções não tratadas no console", b.consoleErrors.length === 0);
} finally {
  // The proof's state goes back to the site's defaults, whatever happened above.
  try {
    withD1((db) => db.prepare("delete from site_settings").run());
  } catch {
    // no table, nothing to put back
  }
  b?.close();
  visitor?.close();
  removeAuthor(author);
  await stack.stop();
}
