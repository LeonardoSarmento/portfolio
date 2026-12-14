---
title: Este portfólio, em formato de caixa de e-mail
summary: Posts, projetos e currículo organizados como uma caixa de entrada, com autor logado, mensagens de contato e tudo no edge.
date: 2026-12-10
curto: Portfólio
resumo: Portfólio em formato de caixa de e-mail, com posts, projetos, currículo e área do autor.
stack: [TanStack Start, TanStack Router, tRPC, Hono, Cloudflare, Better Auth, Tailwind]
repo: https://github.com/LeonardoSarmento/portfolio
demo: https://leosarmento.com
---

# Um portfólio que se lê como uma caixa de e-mail

## Ideia

Em vez de uma página corrida, o site é uma **caixa de entrada**: cada post é um e-mail, cada projeto é uma conversa e a página Sobre é a mensagem de boas-vindas. Quem visita lê tudo sem conta; o autor entra para escrever posts, guardar rascunhos e ler as mensagens do formulário de contato.

## O que tem por dentro

- Posts em Markdown, com sumário, tempo de leitura, busca global e filtros por tema e data.
- Projetos como estudos de caso, com ficha, demonstração e código.
- Currículo montado sozinho a partir da trajetória e dos projetos, em PDF e Markdown, com auditoria de compatibilidade com sistemas de triagem (ATS).
- Formulário de contato que guarda a mensagem mesmo sem conexão e envia quando voltar.
- Painel do autor com editor, rascunhos e caixa de mensagens.

## Tecnologias

Front-end com **TanStack Start**, **TanStack Router** e **Query**, estilizado com **Tailwind**. API em **Hono** com **tRPC**, autenticação com **Better Auth**, e tudo publicado no **Cloudflare** (Workers, D1 e R2).
