# Esboço de tempos da splash (HyperFrames)

`index.html` é só um **esboço dos tempos** da abertura do envelope: formas simples e texto de exemplo, feitos
para acertar a ordem e a duração das etapas (selo, aba, carta subindo, página crescendo). **Não é o site real e
não representa o visual dele.**

- Os tempos que saíram daqui estão em `SPLASH_TIMING`
  (`apps/web/src/components/onboarding/welcome-splash-css.ts`).
- O vídeo que mostra a splash de verdade (o app real, gravado quadro a quadro) é gerado por
  `node scripts/record-splash.mjs [desktop|phone]` e fica em `proof/splash/splash-real-*.mp4`.

Comandos: `npx hyperframes check`, `npx hyperframes snapshot --at 1,2`, `npm run render`.
