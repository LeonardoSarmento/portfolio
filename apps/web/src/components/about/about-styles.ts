import type { TextKey } from "@/i18n/translate";


export const card = "border-line bg-card rounded-[14px] border p-5";
export const section = "font-display m-0 mb-4 text-xl font-extrabold";
export const railTitle = "text-faint m-0 mb-2.5 text-[11px] font-semibold tracking-[0.08em] uppercase";
export const ghostButton = "border-line-3 text-foreground inline-flex h-10 items-center gap-2 rounded-lg border bg-background/40 px-4 text-sm active:scale-[0.97] hover:[@media(hover:hover)]:bg-row-hover";
export const LANGUAGE_COLORS = ["#4ade80", "#60a5fa", "#f472b6", "#fbbf24", "#a78bfa"];

/** The sections of the page, in order: the contents list (left column below 1600 px, right rail above) links to these ids. */
export const SECTIONS: ReadonlyArray<[id: string, label: TextKey]> = [
  ["trabalho", "about.sectionWork"],
  ["ferramentas", "about.sectionTools"],
  ["posts", "about.sectionPosts"],
  ["trajetoria", "about.sectionTimeline"],
  ["pratica", "about.sectionPractice"],
  ["destaques", "about.sectionFeatured"],
  ["github", "about.sectionGithub"],
  ["pesquisa", "about.sectionResearch"],
];
