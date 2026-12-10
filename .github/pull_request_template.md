<!--
Título do PR no formato dos commits (vira o commit do squash e define a versão):
tipo(escopo): descrição curta no imperativo, minúscula, sem ponto
Base: develop (trabalho) · staging (promoção) · main (promoção). Veja /docs/padroes/ci-cd.
-->

## O que mudou

## Por quê

## Como testar

## Prova

<!-- Capturas ou saída de comando gerados por script. Para lógica só de servidor, o teste que exercita o passo. -->

## Checklist

- [ ] `pnpm check`, `pnpm check-types` e `pnpm build` passam
- [ ] Estados vazio, carregando e erro vistos (se há tela de dados)
- [ ] Migração gerada por `pnpm db:generate` e SQL revisado (se mudou o esquema)
- [ ] Nenhum segredo ou `.env` no diff; nada sensível em `VITE_*`
- [ ] Documentação e ADR atualizados (se a mudança os afeta)
- [ ] Nenhuma verificação afrouxada (teste pulado, regra de lint desligada)
