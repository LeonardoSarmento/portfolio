---
title: Homefig, o apartamento em 3D no navegador
summary: Visualizador 3D de um apartamento com planta, iluminação, móveis e instalações, gerado a partir dos PDFs de projeto.
date: 2026-11-11
curto: Homefig
resumo: Visualizador 3D de apartamento no navegador: planta, luz, móveis e instalações.
stack: [TypeScript, React, React Three Fiber, TanStack Router, Tailwind, Cloudflare Workers, Python]
demo: https://homefig.leosarmento.com
---

# Homefig

## O que é

O **Homefig** transforma os PDFs de projeto de um apartamento (arquitetura, elétrica, água fria e esgoto) em um modelo 3D que roda no navegador, para planejar o espaço antes de morar nele.

## O que ele faz

- **3D:** maquete com corte ajustável, como a caixa de corte do Revit.
- **Planta:** vista ortográfica cortada na altura de 1,20 m, com paredes hachuradas, nomes e áreas dos cômodos.
- **Caminhar:** primeira pessoa (WASD e mouse), com colisão nas paredes e nos móveis.
- **Luz:** o sol na posição real para a cidade, conforme a hora e o mês, e uma luminária por cômodo com intensidade e temperatura de cor.
- **Móveis:** catálogo paramétrico; dá para arrastar, girar, duplicar e trocar a cor do tecido.
- **Acabamentos:** cor das paredes e do piso por cômodo.
- **Instalações:** água fria, esgoto e elétrica extraídos das pranchas, que no 3D viram tubos, tomadas e pontos de luz, com paredes e piso em raio-X.

O layout que você monta fica salvo no próprio navegador.

## Como foi feito

- **React 19**, **React Three Fiber** e **zustand** para a cena e o estado, com **TanStack Router** e **Tailwind 4**.
- Um pacote só para o modelo do apartamento (validado com **Zod**, geometria das paredes e colisão), sem depender do three.js.
- Um script em **Python** (PyMuPDF) lê os PDFs vetoriais, calibra a escala pelas cotas e gera o modelo em metros.
- Publicado em **Cloudflare Workers**.

## Onde ver

Está no ar em [homefig.leosarmento.com](https://homefig.leosarmento.com). O código é privado.
