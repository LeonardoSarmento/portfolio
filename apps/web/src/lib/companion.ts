/**
 * What the top bar's companion says and recommends. The tips are real places on the site. The
 * "Recomendo" chip (a book, an article, a tool or a podcast the author likes) is the author's to
 * fill in: while the list is empty the chip is not drawn, so no placeholder reaches a visitor.
 */
export type Recommendation = { kind: "Livro" | "Artigo" | "Ferramenta" | "Podcast"; title: string; href: string };

export const RECOMMENDATIONS: Array<Recommendation> = [];

export type Tip = { text: string; label: string; to?: string; action?: "search" | "shortcuts" | "contact" };

export const TIPS: Array<Tip> = [
  { text: "Escrevi alguns posts por aqui. Quer ler?", label: "Ler os posts", to: "/posts" },
  { text: "Quer ver o que eu construí?", label: "Ver projetos", to: "/projetos" },
  { text: "Tem uma proposta ou dúvida?", label: "Escrever mensagem", action: "contact" },
  { text: "Prefere saber quem sou antes?", label: "Abrir o Sobre", to: "/" },
  { text: "Quer o currículo?", label: "Ver o currículo", to: "/curriculo" },
  { text: "Procurando algo específico?", label: "Buscar (Ctrl K)", action: "search" },
  { text: "Sabia que existem atalhos de teclado?", label: "Ver atalhos", action: "shortcuts" },
];
