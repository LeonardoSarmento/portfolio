/**
 * What the top bar's companion says and recommends. The tips are real places on the site. The
 * "Recomendo" chip (a book, an article, a tool or a podcast the author likes) is the author's to
 * fill in: while the list is empty the chip is not drawn, so no placeholder reaches a visitor.
 */
export type Recommendation = { kind: "Livro" | "Artigo" | "Ferramenta" | "Podcast"; title: string; href: string };

export const RECOMMENDATIONS: Array<Recommendation> = [];

/** `on`: a tip that only the screens under that path say (the others never hear it). */
export type Tip = { text: string; label: string; to?: string; action?: "search" | "shortcuts" | "contact"; on?: string };

export const TIPS: Array<Tip> = [
  { text: "Escrevi alguns posts por aqui. Quer ler?", label: "Ler os posts", to: "/posts" },
  { text: "Quer ver o que eu construí?", label: "Ver projetos", to: "/projetos" },
  { text: "Tem uma proposta ou dúvida?", label: "Escrever mensagem", action: "contact" },
  { text: "Prefere saber quem sou antes?", label: "Abrir o Sobre", to: "/" },
  { text: "Quer o currículo?", label: "Ver o currículo", to: "/curriculo" },
  { text: "Procurando algo específico?", label: "Buscar (Ctrl K)", action: "search" },
  { text: "Sabia que existem atalhos de teclado?", label: "Ver atalhos", action: "shortcuts" },
  { text: "Procurando um tema? A busca acha trechos dentro dos posts.", label: "Buscar (Ctrl K)", action: "search", on: "/posts" },
  { text: "Gostou de algum projeto? Me conta o que achou.", label: "Escrever mensagem", action: "contact", on: "/projetos" },
  { text: "Prefere ler antes de escrever? O currículo está a um clique.", label: "Ver o currículo", to: "/curriculo", on: "/contato" },
  { text: "Quer ver isso na prática? Os projetos têm demonstração e código.", label: "Ver projetos", to: "/projetos", on: "/curriculo" },
];
