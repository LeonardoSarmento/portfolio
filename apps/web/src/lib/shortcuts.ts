/**
 * What the help panel (?) lists, written by hand. J, K and Esc are registered in the inbox; the
 * rest in GlobalShortcuts. Change a key there and here together.
 */
export const SHORTCUT_GROUPS = [
  {
    title: "Leitura",
    items: [
      { label: "Próximo e-mail", keys: ["J"] },
      { label: "E-mail anterior", keys: ["K"] },
      { label: "Voltar à lista", keys: ["Esc"] },
      { label: "Recolher barra lateral", keys: ["B"] },
    ],
  },
  {
    title: "Navegação",
    items: [
      { label: "Ir para Posts", keys: ["G", "I"] },
      { label: "Ir para Projetos", keys: ["G", "P"] },
      { label: "Busca global", keys: ["Ctrl", "K"] },
      { label: "Buscar nesta lista", keys: ["/"] },
      { label: "Escrever post", keys: ["N"] },
      { label: "Nova mensagem (Contato)", keys: ["C"] },
    ],
  },
] as const;
