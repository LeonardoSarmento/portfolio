# Idiomas do site (i18n)

pt-BR (original, sem prefixo), en-US (`/en/...`) e zh-CN (`/zh/...`). Sem dependências: o TanStack Router
(`rewrite`, como no guia oficial) cuida do endereço e dicionários TypeScript tipados cuidam do texto.
Domínio do site (canonical e hreflang): `lib/site.ts`.

## Como funciona

| Peça | Arquivo | Responsabilidade (uma só) |
| --- | --- | --- |
| Quais idiomas existem | `config.ts` | lista, prefixo na URL, nome no seletor |
| Endereço <-> idioma | `url.ts` | tira o prefixo ao ler a URL e o devolve ao escrever um link. Funções puras |
| Texto | `messages/<idioma>/<area>.ts` | um arquivo por área (`nav`, `posts`, `about`...); `pt-BR` é o contrato |
| Buscar o texto | `translate.ts` | `createTranslate(locale)`: função pura, sem estado |
| React | `react.tsx` | `I18nProvider`, `useT()`, `useI18n()`, `useDates()` |
| Datas | `lib/dates.ts` | meses escritos à mão por idioma (a hidratação exige o mesmo texto no servidor e no navegador) |
| SEO | `seo.ts` | canonical e `hreflang` de cada página |
| Conteúdo do autor | `lib/about-text.ts` | tradução dos textos de `lib/about.ts` (Sobre) |
| Seletores | `components/layout/site-preferences.tsx` | idioma e tema na barra do topo (menu) e na gaveta do celular |

O roteador (`router.tsx`) cria **um** `LocaleStore` por roteador (o servidor cria um roteador por requisição, então
dois visitantes nunca dividem idioma). O `rewrite` preenche o store a cada URL lida. As rotas continuam escritas
**uma vez, sem prefixo**: `/en/posts` e `/posts` são a mesma rota.

Trocar de idioma é carregar o endereço do outro idioma (um link normal, não navegação interna): o servidor já
entrega a página no idioma certo, e um link compartilhado mantém o idioma.

## Traduzir uma tela

1. Crie a área nos três idiomas: `messages/pt-BR/meuAssunto.ts` (`export const meuAssunto = { ... }`) e os mesmos
   arquivos em `en-US` e `zh-CN` (`export const meuAssunto: Messages["meuAssunto"] = { ... }`). Registre a área no
   `index.ts` de cada idioma. O compilador diz o que faltar, e `i18n.test.ts` confere que as chaves são iguais.
2. No componente: `const t = useT();` e `t("meuAssunto.titulo")`, `t("meuAssunto.vazio", 3)`.
3. Datas: `const { shortDay, longDay } = useDates();`.

Texto que depende de valor (nome, número) é **função**: cada idioma põe o valor onde a gramática pede, e plural é
decisão de cada idioma (o chinês não tem). Não monte frase juntando pedaços de texto.

Listas de itens (menus, abas): guarde a **chave** (`TextKey`) no dado e traduza ao desenhar (`t(item.label)`).

Fora do React (um toast criado pelo cache de consultas): `createTranslate(store.locale)`.

## Adicionar um idioma

1. `config.ts`: acrescente em `LOCALES` e em `LOCALE_INFO` (prefixo, nome, sigla).
2. `messages/<idioma>/` com todas as áreas (copie uma pasta existente) e registre em `messages/index.ts`.
3. `lib/dates.ts` (`CALENDAR`), `lib/about.ts` (`MONTHS`) e `lib/about-text.ts` (textos do Sobre).
4. `public/sw.js` (arquivo estático, que não importa código): acrescente o prefixo na expressão `PRIVATE`.
5. O compilador aponta o que faltar e o seletor ganha o botão sozinho; o script do splash lê os prefixos de
   `LOCALE_INFO`.

## Tema (claro, escuro, sistema)

`lib/theme.ts` guarda a escolha em `localStorage` e põe/tira a classe `dark` no `<html>` (um script no `<head>` faz
isso antes da primeira pintura, sem piscar). As cores vêm de variáveis (`packages/ui/src/styles/globals.css`: um
conjunto em `:root`, outro em `.dark`); escreva `bg-side`, `text-dim`, `border-line`... e não um hex.

## O que continua em português (de propósito)

- **Posts e projetos**: são texto do autor (banco e `content/`); o corpo leva `lang="pt-BR"`. Para ter versões, é
  preciso um campo de idioma nos posts.
- **Área do autor** (`routes/_auth`: painel, rascunhos, editor, mensagens, configurações, análises): só o autor vê, e
  a camada leva `lang="pt-BR"`. Para traduzir, siga o passo a passo acima.
- **Currículo gerado** (texto, PDF e auditoria ATS, `lib/resume*.ts`): sai em português; o PDF em chinês pede uma
  fonte CJK embutida. A moldura da página é traduzida.
- **Mensagens de validação do servidor** (`packages/api/src/schemas`) e `packages/ui` (editor de texto).
- **Páginas de documentação do protótipo** (`/design/*`).
- O texto do perfil que o autor edita em Configurações vale só para o português; os outros idiomas mostram a
  tradução de `lib/about-text.ts` (nome e links valem para todos).

Analytics e links de compartilhar de posts usam o endereço sem prefixo de propósito (os posts são de um idioma só).
