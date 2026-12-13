# Idiomas do site (i18n)

pt-BR (original, sem prefixo), en-US (`/en/...`) e zh-CN (`/zh/...`). Sem dependências: o TanStack Router
(`rewrite`, como no guia oficial) cuida do endereço e dicionários TypeScript tipados cuidam do texto.

## Como funciona

| Peça | Arquivo | Responsabilidade (uma só) |
| --- | --- | --- |
| Quais idiomas existem | `config.ts` | lista, prefixo na URL, nome no seletor |
| Endereço <-> idioma | `url.ts` | tira o prefixo ao ler a URL e o devolve ao escrever um link. Funções puras |
| Texto | `messages/<idioma>.ts` | `pt-BR.ts` é o contrato; os outros têm as mesmas chaves |
| Buscar o texto | `translate.ts` | `createTranslate(locale)`: função pura, sem estado |
| React | `react.tsx` | `I18nProvider`, `useT()`, `useI18n()` |
| Seletor | `components/layout/language-switcher.tsx` | links simples para a mesma página em outro idioma |

O roteador (`router.tsx`) cria **um** `LocaleStore` por roteador (o servidor cria um roteador por requisição, então
dois visitantes nunca dividem idioma). O `rewrite` preenche o store a cada URL lida. As rotas continuam escritas
**uma vez, sem prefixo**: `/en/posts` e `/posts` são a mesma rota.

Trocar de idioma é carregar o endereço do outro idioma (um `<a>`, não navegação interna): o servidor já entrega a
página no idioma certo, e um link compartilhado mantém o idioma.

## Traduzir uma tela

1. Em `messages/pt-BR.ts`, crie (ou use) uma área: `meuAssunto: { titulo: "...", vazio: (n: number) => ... }`.
2. O compilador passa a exigir a mesma área em `en-US.ts` e `zh-CN.ts`. Preencha.
3. No componente: `const t = useT();` e `t("meuAssunto.titulo")`, `t("meuAssunto.vazio", 3)`.

Texto que depende de valor (nome, número) é **função**: cada idioma põe o valor onde a gramática pede, e plural é
decisão de cada idioma (o chinês não tem). Não monte frase juntando pedaços de texto.

Fora do React (um toast criado pelo cache de consultas): `createTranslate(store.locale)`.

## Adicionar um idioma

1. `config.ts`: acrescente em `LOCALES` e em `LOCALE_INFO` (prefixo, nome, sigla).
2. `messages/<idioma>.ts` com `const x: Messages = {...}` e registre em `messages/index.ts`.
3. `public/sw.js` (um arquivo estático, que não importa código): acrescente o prefixo na expressão `PRIVATE`.
4. O compilador aponta o que faltar e o seletor ganha o botão sozinho; o script do splash lê os prefixos de
   `LOCALE_INFO`. `i18n.test.ts` confere que todos têm as mesmas chaves.

## Telas ainda em português

`<html lang>` segue o idioma da página, e o que ainda não foi traduzido (a área da página, a barra do companheiro, o
splash) leva `lang="pt-BR"` para os leitores de tela. Ao migrar uma tela, tire o `lang` dela (`routes/__root.tsx`).

Falta também: `<link rel="alternate" hreflang>` e canonical, que pedem o endereço público do site (URL absoluta).
Os links de compartilhar/copiar de posts e a análise de visitas usam o endereço sem prefixo de propósito (os posts
são de um idioma só).

## O que ainda está só em português (a migrar, por área)

Traduzidos nesta entrega: o casco (barra lateral, menu do celular, navegação inferior, menu da conta, 404, erros do
cache de consultas, título e `<html lang>`).

Faltam, seguindo o mesmo passo a passo: lista e leitor de posts, projetos, Sobre/currículo (`lib/about.ts`,
`lib/resume.ts`: são conteúdo do autor, decidir se terão uma versão por idioma), contato, configurações, análises,
rascunhos/editor, `packages/ui` (editor de texto) e as mensagens de validação do servidor (`packages/api/src/schemas`).
Datas: `lib/dates.ts` tem os meses escritos à mão (de propósito, para a hidratação); a versão por idioma entra como
uma área de mensagens (`datas.meses`), não como `Intl`.

Os posts e projetos são conteúdo do autor (banco e `content/`): continuam em um idioma só até existir um campo de
idioma neles.
