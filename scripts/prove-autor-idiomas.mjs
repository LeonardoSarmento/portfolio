#!/usr/bin/env node
// Proof that the author's screens (panel, drafts, editor, messages, settings, analytics) follow the language of the
// address (/en/..., /zh/...), against the REAL local stack. The author signs in through the login screen. Each screen is
// opened in English and in Chinese: the heading is translated, no Portuguese label is left, and the page has no
// horizontal scroll. Screenshots go to proof/autor-idiomas/; open each PNG before claiming "done".
//
//   node scripts/prove-autor-idiomas.mjs
import { authorEmail, bootstrapAuthor, loginThroughTheScreen, removeAuthor } from "./lib/author.mjs";
import { check, hasText, openBrowser } from "./lib/browser.mjs";
import { startStack } from "./lib/stack.mjs";

authorEmail();
const stack = await startStack({ allowSignup: "true" });
console.log(`pilha real: web ${stack.webUrl}, servidor ${stack.serverUrl}`);
let author;
let b;
// Words that only exist in the Portuguese interface of these screens.
const PORTUGUESE = /\b(Rascunhos?|Mensagens|Painel|Salvar|Configurações|Análises|Escrever|Publicados|Nenhuma|Carregando|Cancelar|Excluir|Companheiro|Fundo animado|Arraste|arquivo|Visualizações|Visitantes)\b/;
const SCREENS = [
  { path: "/dashboard", en: "Dashboard", zh: "仪表盘", name: "painel" },
  { path: "/rascunhos", en: "Drafts", zh: "草稿", name: "rascunhos" },
  { path: "/mensagens", en: "Messages", zh: "留言", name: "mensagens" },
  { path: "/configuracoes", en: "Settings", zh: "设置", name: "configuracoes" },
  { path: "/analytics", en: "Analytics", zh: "数据分析", name: "analises" },
  { path: "/escrever", en: "Save draft", zh: "保存草稿", name: "editor" },
];
try {
  author = await bootstrapAuthor(stack);
  b = await openBrowser({ baseUrl: stack.webUrl, outDir: "proof/autor-idiomas", name: "autor-idiomas" });
  const { go, shot, evaluate, viewport } = b;
  await viewport(1360, 1000, false);
  check("o autor entra pela tela de login", await loginThroughTheScreen(b, author));

  for (const [prefix, key, label] of [["/en", "en", "inglês"], ["/zh", "zh", "chinês"]]) {
    console.log(`Área do autor em ${label}`);
    for (const screen of SCREENS) {
      const expected = screen[key];
      await go(`${prefix}${screen.path}`, hasText(expected));
      const text = await evaluate("document.body.innerText");
      check(`${prefix}${screen.path}: mostra "${expected}"`, text.includes(expected));
      check(`${prefix}${screen.path}: nenhum rótulo em português ${PORTUGUESE.exec(text)?.[0] ?? ""}`, !PORTUGUESE.test(text));
      check(`${prefix}${screen.path}: <html lang> acompanha o idioma`, (await evaluate("document.documentElement.lang")) === (key === "en" ? "en-US" : "zh-CN"));
      check(`${prefix}${screen.path}: sem rolagem horizontal`, await b.noHScroll());
      await shot(`${key}-${screen.name}`);
    }
  }

  console.log("O português continua igual");
  await go("/dashboard", hasText("Painel"));
  check("/dashboard em português mostra Painel", (await evaluate("document.body.innerText")).includes("Painel"));
  check("sem avisos de hidratação", !b.consoleMessages.some((message) => /hydrat|did not match/i.test(message)));
  check("sem exceções não tratadas no console", b.consoleErrors.length === 0);
} finally {
  b?.close();
  removeAuthor(author);
  await stack.stop();
}
