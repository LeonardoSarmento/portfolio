import type { ReactNode } from "react";

type Tone = "red" | "amber" | "green" | "blue" | "gray";

const toneClass: Record<Tone, string> = {
  red: "bg-red-500/10 text-red-700 ring-red-500/25 dark:text-red-300",
  amber: "bg-amber-500/10 text-amber-800 ring-amber-500/30 dark:text-amber-300",
  green: "bg-emerald-500/10 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
  blue: "bg-sky-500/10 text-sky-700 ring-sky-500/25 dark:text-sky-300",
  gray: "bg-fd-muted text-fd-muted-foreground ring-fd-border",
};

function toneOf(text: string): Tone {
  const word = text.trim().toLowerCase();
  if (word.startsWith("alta")) {
    return "red";
  }
  if (word.startsWith("média") || word.startsWith("media") || word.startsWith("proposta")) {
    return "amber";
  }
  if (word.startsWith("corrigido") || word.startsWith("aceita") || word.startsWith("must")) {
    return "green";
  }
  if (word.startsWith("should")) {
    return "blue";
  }
  return "gray";
}

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(textOf).join("");
  }
  return "";
}

/** Small colored badge for priorities and statuses inside tables. */
export function Status({ children }: { children: ReactNode }) {
  const tone = toneOf(textOf(children));
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${toneClass[tone]}`}
    >
      {children}
    </span>
  );
}
