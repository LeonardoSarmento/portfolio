/**
 * What the top bar's companion says and recommends. The tips are real places on the site; their words live in the
 * dictionaries (`companion.tips.<id>`), so each language says them its own way. The "Recomendo" chip (a book, an
 * article, a tool or a podcast the author likes) is the author's to fill in: while the list is empty the chip is not
 * drawn, so no placeholder reaches a visitor.
 */
export type Recommendation = { kind: string; title: string; href: string };

export const RECOMMENDATIONS: Array<Recommendation> = [];

export type TipId = "posts" | "projects" | "message" | "about" | "resume" | "search" | "shortcuts" | "searchPosts" | "messageProjects" | "resumeContact" | "projectsResume";

/** `on`: a tip that only the screens under that path say (the others never hear it). */
export type Tip = { id: TipId; to?: string; action?: "search" | "shortcuts" | "contact"; on?: string };

export const TIPS: Array<Tip> = [
  { id: "posts", to: "/posts" },
  { id: "projects", to: "/projetos" },
  { id: "message", action: "contact" },
  { id: "about", to: "/" },
  { id: "resume", to: "/curriculo" },
  { id: "search", action: "search" },
  { id: "shortcuts", action: "shortcuts" },
  { id: "searchPosts", action: "search", on: "/posts" },
  { id: "messageProjects", action: "contact", on: "/projetos" },
  { id: "resumeContact", to: "/curriculo", on: "/contato" },
  { id: "projectsResume", to: "/curriculo", on: "/curriculo" },
];
