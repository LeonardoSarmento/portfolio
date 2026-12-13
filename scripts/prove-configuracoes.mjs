#!/usr/bin/env node
// Proof for the author's settings screen (/configuracoes), against the REAL local stack: the author signs in
// through the login screen, changes the profile (the About page shows it), sends a portrait through the cropper
// (it is stored in R2 and drawn at every place that shows the author), changes and restores the companion, and
// a visitor cannot open the screen. Everything is put back at the end. Screenshots go to proof/configuracoes/;
// open each PNG before claiming "done".
//
//   node scripts/prove-configuracoes.mjs            (set EDGE_PATH to your Edge/Chrome binary if needed)
import { festiveFor } from "../apps/web/src/lib/festivities.ts";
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
  await go("/configuracoes", hasText("Fundo animado"));
  for (const name of ["Foto", "Companheiro", "Fundo animado", "Perfil"]) {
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
  check("o gato é o desenho escolhido por padrão", await evaluate(`document.querySelector('section[aria-label="Companheiro"] [role=radio][aria-checked=true]')?.innerText.trim() === 'Cat'`));
  await evaluate(`[...document.querySelectorAll('[role=radio]')].find((x) => x.innerText.trim() === 'Mug').click()`);
  await sleep(300);
  await evaluate(`[...document.querySelectorAll('section[aria-label="Companheiro"] button')].find((x) => x.textContent.includes('Salvar companheiro')).click()`);
  check("avisa que o companheiro foi salvo", await waitText("Companheiro salvo"));
  check("o desenho escolhido fica guardado", JSON.stringify(withD1((db) => db.prepare("select companion from site_settings where id = 'site'").get()?.companion ?? "")).includes("mug"));
  await shot("4-companheiro");
  await evaluate(`[...document.querySelectorAll('section[aria-label="Companheiro"] button')].find((x) => x.textContent.includes('Voltar ao gato')).click()`);
  check("voltar ao gato", await waitText("Voltou o gato"));
  await evaluate(`[...document.querySelectorAll('section[aria-label="Companheiro"] button')].find((x) => x.textContent.includes('desenho próprio')).click()`);
  await evaluate(`(() => { const t = document.querySelector('textarea[name="json"]'); const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(t, '{"version":1,"id":"x","name":"X","body":{"path":"M5 5<script>"},"eyes":{"x":50,"y":40,"spacing":10,"scale":1}}'); t.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await evaluate(`[...document.querySelectorAll('section[aria-label="Companheiro"] button')].find((x) => x.textContent.includes('Ver este desenho')).click()`);
  await sleep(300);
  check("um desenho inválido é recusado com a explicação", await evaluate(`!!document.querySelector('section[aria-label="Companheiro"] [role=alert]')`));

  console.log("Companheiro: aparência");
  await go("/configuracoes", hasText("Fundo animado"));
  const companionBtn = (label) => evaluate(`[...document.querySelectorAll('section[aria-label="Companheiro"] button')].find((x) => x.textContent.includes('${label}')).click()`);
  check("os olhos seguem o cursor por padrão", await evaluate(`document.querySelector('section[aria-label="Companheiro"] #follow')?.getAttribute('aria-checked') === 'true'`));
  await fill("eyeColor", "#112233");
  await evaluate(`[...document.querySelectorAll('section[aria-label="Companheiro"] [role=radio]')].find((x) => x.innerText.startsWith('Vidro')).click()`);
  await evaluate(`document.querySelector('section[aria-label="Companheiro"] #follow').click()`);
  await sleep(500);
  await evaluate(`document.getElementById('companheiro').scrollIntoView({ block: 'start' })`);
  await sleep(600);
  await shot("4b-companheiro-aparencia");
  check("uma cor dos olhos inválida bloqueia o salvar", await (async () => { await fill("eyeColor", "azul"); await sleep(200); const off = await evaluate(`[...document.querySelectorAll('section[aria-label="Companheiro"] button')].find((x) => x.textContent.includes('Salvar companheiro')).disabled`); await fill("eyeColor", "#112233"); await sleep(200); return off; })());
  await companionBtn("Salvar companheiro");
  check("avisa que o companheiro foi salvo com as opções", await waitText("Companheiro salvo"));
  const storedCompanion = () => JSON.stringify(withD1((db) => db.prepare("select companion from site_settings where id = 'site'").get()?.companion ?? ""));
  check("as opções ficam guardadas (cursor desligado, olhos, vidro)", storedCompanion().includes('follow\\":false') && storedCompanion().includes("#112233") && storedCompanion().includes("glass"));
  await go("/", hasText("Leonardo"));
  await sleep(1200);
  check("o site segue funcionando com o acabamento escolhido", b.consoleErrors.length === 0);
  await go("/configuracoes", hasText("Fundo animado"));
  await companionBtn("Voltar ao gato");
  check("voltar ao gato apaga as opções", await waitText("Voltou o gato") && withD1((db) => db.prepare("select companion from site_settings where id = 'site'").get()?.companion ?? null) === null);

  console.log("Fundo animado");
  const pickLook = (name) => evaluate(`[...document.querySelectorAll('section[aria-label="Fundo animado"] [role=radio]')].find((x) => x.textContent.includes('${name}')).click()`);
  const press = (label) => evaluate(`[...document.querySelectorAll('section[aria-label="Fundo animado"] button')].find((x) => x.textContent.includes('${label}')).click()`);
  const storedBg = () => JSON.stringify(withD1((db) => db.prepare("select background from site_settings where id = 'site'").get()?.background ?? "null"));
  const lookOf = async (path) => { await go(path, () => true); await sleep(1200); return evaluate(`document.querySelector('[data-testid=ambient]')?.dataset.mode ?? 'nenhum'`); };
  await go("/configuracoes", hasText("Fundo animado"));
  check("o fundo padrão são os pontos", await evaluate(`document.querySelector('section[aria-label="Fundo animado"] [role=radio][aria-checked=true]')?.textContent.includes('Pontos')`));
  check("sem mudança, o botão de salvar fica desligado", await evaluate(`[...document.querySelectorAll('section[aria-label="Fundo animado"] button')].find((x) => x.textContent.includes('Salvar fundo')).disabled`));
  await pickLook("Aurora");
  await sleep(200);
  check("na aurora as ondas e o cursor não se aplicam", await evaluate(`!document.querySelector('section[aria-label="Fundo animado"] [role=switch]')`));
  await evaluate(`document.getElementById('fundo').scrollIntoView({ block: 'center' })`);
  await sleep(500);
  await shot("5-fundo-aurora");
  await press("Salvar fundo");
  check("avisa que o fundo foi salvo", await waitText("Fundo salvo"));
  check("a aurora fica guardada", storedBg().includes("aurora"));
  check("o Sobre (outra tela) usa a aurora", (await lookOf("/")) === "aurora");
  await go("/configuracoes", hasText("Fundo animado"));
  await pickLook("Grade");
  await sleep(200);
  await evaluate(`document.querySelector('section[aria-label="Fundo animado"] #pulses').click()`);
  await press("Salvar fundo");
  await waitText("Fundo salvo");
  check("a grade sem ondas fica guardada", storedBg().includes("grid") && storedBg().includes('pulses\\":false'));
  check("o Sobre usa a grade", (await lookOf("/")) === "grid");
  await go("/configuracoes", hasText("Fundo animado"));
  await evaluate(`document.getElementById('fundo').scrollIntoView({ block: 'center' })`);
  await sleep(500);
  await shot("6-fundo-grade");
  await pickLook("Nenhum");
  await press("Salvar fundo");
  await waitText("Fundo salvo");
  check("com 'Nenhum' o fundo some", (await lookOf("/")) === "nenhum");

  console.log("Fundos festivos");
  const painted = (testId) => evaluate(`(() => { const c = document.querySelector('[data-testid="${testId}"] canvas'); if (!c || !c.width) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) { if (d[i] > 0) return true; } return false; })()`);
  await go("/configuracoes", hasText("Fundo animado"));
  for (const [name, mode, slug] of [["Natal", "natal", "natal"], ["Ano Novo", "ano-novo", "ano-novo"], ["Carnaval", "carnaval", "carnaval"], ["Festa junina", "junina", "junina"], ["Halloween", "halloween", "halloween"], ["Dia dos Namorados", "namorados", "namorados"]]) {
    await evaluate(`document.getElementById('fundo').scrollIntoView({ block: 'start' })`);
    await pickLook(name);
    await sleep(2800);
    check(`prévia: ${name} desenha na tela`, (await evaluate(`document.querySelector('[data-testid=ambient-preview]')?.dataset.mode`)) === mode && (await painted("ambient-preview")));
    check(`${name}: sem os interruptores dos pontos`, await evaluate(`!document.querySelector('section[aria-label="Fundo animado"] [role=switch]')`));
    await shot(`9-fundo-${slug}`);
  }
  await pickLook("Natal");
  await press("Salvar fundo");
  check("avisa que o fundo festivo foi salvo", await waitText("Fundo salvo"));
  check("o Natal fica guardado", storedBg().includes("natal"));
  check("o Sobre usa o Natal, com neve desenhada", (await lookOf("/")) === "natal" && (await painted("ambient")));
  await sleep(1500);
  check("o cabeçalho fica limpo: nada é desenhado atrás dele", await evaluate(`(() => { const c = document.querySelector('[data-testid="ambient"] canvas'); const hdr = document.querySelector('[data-ambient-inset]'); if (!c || !hdr) return false; const host = c.parentElement.parentElement; const inset = Math.round((hdr.getBoundingClientRect().bottom - host.getBoundingClientRect().top) * (c.width / c.clientWidth)); if (inset <= 0) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, inset).data; for (let i = 3; i < d.length; i += 4) { if (d[i] > 0) return false; } return true; })()`));
  await shot("10-sobre-natal");
  await go("/configuracoes", hasText("Fundo animado"));
  await pickLook("Automático");
  await sleep(600);
  const today = festiveFor(new Date()) ?? "dots";
  check(`o automático mostra hoje: ${today}`, (await evaluate(`document.querySelector('[data-testid=ambient-preview]')?.dataset.mode`)) === today);
  await press("Salvar fundo");
  await waitText("Fundo salvo");
  check("o automático fica guardado e vale em outra tela", storedBg().includes("auto") && (await lookOf("/")) === today);
  await go("/configuracoes", hasText("Fundo animado"));
  await press("Voltar ao padrão");
  check("voltar ao padrão", await waitText("Voltou o fundo padrão"));
  check("o fundo padrão apaga a escolha guardada", storedBg() === '"null"' || storedBg() === "null");
  check("os pontos voltam", (await lookOf("/")) === "dots");

  console.log("GitHub");
  await go("/configuracoes", hasText("Fundo animado"));
  await evaluate(`document.getElementById('github').scrollIntoView({ block: 'center' })`);
  await sleep(500);
  check("o bloco GitHub mostra o botão Atualizar agora", await evaluate(`!!document.querySelector('section[aria-label="GitHub"] button')`));
  await shot("6b-github-antes");
  await evaluate(`[...document.querySelectorAll('section[aria-label="GitHub"] button')].find((x) => x.textContent.includes('Atualizar agora')).click()`);
  check("avisa que os números foram atualizados", await waitText("Números do GitHub atualizados"));
  await sleep(500);
  check("e mostra a data da última atualização", await evaluate(`/Última atualização em [0-9]{2}\\/[0-9]{2}\\/[0-9]{4}/.test(document.querySelector('section[aria-label="GitHub"]').innerText)`));
  await shot("6c-github-depois");
  await evaluate(`[...document.querySelectorAll('section[aria-label="GitHub"] button')].find((x) => x.textContent.includes('Atualizar agora')).click()`);
  check("um segundo clique logo em seguida é recusado com aviso", await waitText("Já estava atualizado"));

  console.log("Navegação e celular");
  await go("/configuracoes", hasText("Fundo animado"));
  await evaluate(`[...document.querySelectorAll('nav[aria-label="Seções das configurações"] button')].find((x) => x.textContent === 'Links').click()`);
  await sleep(1200);
  check("o item da navegação lateral leva à seção e fica marcado", await evaluate(`document.querySelector('nav[aria-label="Seções das configurações"] [aria-current=true]')?.textContent === 'Links'`));
  await shot("7-perfil-links");
  await viewport(390, 844, true);
  await go("/configuracoes", hasText("Fundo animado"));
  check("no celular, sem rolagem horizontal", await b.noHScroll());
  check("no celular, nenhum cartão passa da largura da tela", await evaluate(`[...document.querySelectorAll("section[aria-label]")].every((x) => x.getBoundingClientRect().right <= window.innerWidth + 1)`));
  await evaluate(`document.getElementById('fundo').scrollIntoView({ block: 'start' })`);
  await sleep(600);
  await shot("8-celular-fundo");
  await viewport(1360, 1000, false);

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
