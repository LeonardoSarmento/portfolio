"use client";

import type mermaidApi from "mermaid";
import { use, useId, useSyncExternalStore } from "react";

type MermaidApi = typeof mermaidApi;

const cache = new Map<string, Promise<unknown>>();

function cachePromise<T>(key: string, setPromise: () => Promise<T>): Promise<T> {
  const cached = cache.get(key);
  if (cached) {
    return cached as Promise<T>;
  }
  const promise = setPromise();
  cache.set(key, promise);
  return promise;
}

function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => observer.disconnect();
}

function MermaidContent({ chart }: { chart: string }) {
  const id = useId();
  const theme = useSyncExternalStore(subscribeTheme, () =>
    document.documentElement.classList.contains("dark") ? "dark" : "default",
  );
  const { default: mermaid } = use(
    cachePromise<{ default: MermaidApi }>("mermaid", () => import("mermaid")),
  );

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "loose",
    fontFamily: "inherit",
    themeCSS: "margin: 1.5rem auto 0;",
    flowchart: { wrappingWidth: 480, nodeSpacing: 40, rankSpacing: 48, padding: 14 },
    theme,
  });

  const { svg, bindFunctions } = use(
    cachePromise(`${chart}-${theme}`, () =>
      mermaid.render(id, chart.replaceAll(String.raw`\n`, "\n")),
    ),
  );

  return (
    <div
      ref={(container) => {
        if (container) {
          bindFunctions?.(container);
        }
      }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

/** Renders a Mermaid diagram on the client; follows the light/dark theme. */
export function Mermaid({ chart }: { chart: string }) {
  // `false` on the server and during hydration.
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  if (!isClient) {
    return null;
  }
  return <MermaidContent chart={chart} />;
}
