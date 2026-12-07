/** Search filter chips: the first URL segment of a page is its tag. */
export const searchTags = {
  pt: {
    produto: "Produto",
    arquitetura: "Arquitetura",
    decisoes: "Decisões",
    padroes: "Padrões",
    guias: "Guias",
  },
  en: {
    produto: "Product",
    arquitetura: "Architecture",
    decisoes: "Decisions",
    padroes: "Standards",
    guias: "Guides",
  },
} as const;

/** Links shown while the search box is empty. */
export const searchLinks: Record<"pt" | "en", Array<[string, string]>> = {
  pt: [
    ["Fluxos de uso (BPMN)", "/docs/produto/fluxos"],
    ["Requisitos e histórias de usuário", "/docs/produto/requisitos"],
    ["Registro de decisões", "/docs/decisoes"],
    ["Princípios de projeto (SOLID)", "/docs/padroes/principios"],
    ["Fluxo de trabalho", "/docs/guias/fluxo-de-trabalho"],
  ],
  en: [
    ["Usage flows (BPMN)", "/en/docs/produto/fluxos"],
    ["Requirements and user stories", "/en/docs/produto/requisitos"],
    ["Decision log", "/en/docs/decisoes"],
    ["Design principles (SOLID)", "/en/docs/padroes/principios"],
    ["Workflow", "/en/docs/guias/fluxo-de-trabalho"],
  ],
};
