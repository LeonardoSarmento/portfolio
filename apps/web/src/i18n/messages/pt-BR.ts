/**
 * The original text, and the contract: `Messages` (below) is this object's shape, so every other language must have
 * the very same keys or the compiler says which are missing. A message is a string, or a function when the text
 * depends on a value (a name, a count); a function lets each language put the value where its grammar wants it.
 *
 * Organised by area ("nav", "errors", ...): to translate a new screen, add its area here and in each language.
 */
export const ptBR = {
  brand: {
    name: "Leonardo Sarmento",
    tagline: "Portfólio · inbox",
    title: "Leonardo Sarmento · Portfólio",
  },
  nav: {
    sidebar: "Barra lateral",
    collapseSidebar: "Recolher barra lateral",
    collapseHint: "Recolher (B)",
    expandSidebar: "Expandir barra lateral",
    expand: "Expandir",
    menu: "Menu",
    openMenu: "Abrir menu",
    closeMenu: "Fechar menu",
    bottom: "Navegação inferior",
    search: "Buscar em tudo",
    searchShort: "Buscar",
    searchWithKey: "Buscar em tudo (Ctrl K)",
    write: "Escrever post",
    writeWithKey: "Escrever post (N)",
    folders: "Pastas",
    posts: "Posts",
    projects: "Projetos",
    about: "Sobre",
    contact: "Contato",
    archive: "Arquivo",
    authorArea: "Área do autor",
    author: "Autor",
    panel: "Painel",
    analytics: "Análises",
    drafts: "Rascunhos",
    myPosts: "Meus posts",
    messages: "Mensagens",
    settings: "Configurações",
    views: "Vistas",
    unread: "Não lidas",
    starred: "Favoritos",
    readLater: "Ler depois",
    archived: "Arquivadas",
    topics: "Temas",
    continueReading: "Continuar lendo",
    continueReadingFor: (title: string) => `Continuar lendo: ${title}`,
    minutesLeft: (minutes: number) => `Faltam ${minutes} min`,
    signIn: "Entrar",
    signInHint: "Autor? Entre para escrever e ver rascunhos.",
    signedInAs: (name: string) => `Conectado como ${name}.`,
  },
  account: {
    menuOf: (name: string) => `Menu da conta de ${name}`,
    signOut: "Sair da conta",
  },
  notFound: {
    title: "Página não encontrada",
    text: "O endereço pode ter mudado. Volte para a caixa de entrada ou busque pelo assunto.",
    inbox: "Caixa de entrada",
    back: "Voltar",
    search: "Buscar",
  },
  errors: {
    forbidden: "Somente o autor do site pode fazer isso.",
    sessionEnded: "Sua sessão terminou. Entre de novo.",
    offline: "Sem conexão com o servidor. Verifique a internet.",
    retry: "tentar de novo",
  },
  theme: {
    label: "Tema",
    light: "Claro",
    dark: "Escuro",
    system: "Sistema",
  },
  companion: {
    label: "Companheiro",
    botHint: "Companheiro. Toque para uma nova dica.",
    previous: "Dica anterior",
    next: "Próxima dica",
    recommend: "RECOMENDO",
    recommendation: (kind: string, title: string) => `Recomendação (${kind}): ${title}`,
    tips: {
      posts: { text: "Escrevi alguns posts por aqui. Quer ler?", label: "Ler os posts" },
      projects: { text: "Quer ver o que eu construí?", label: "Ver projetos" },
      message: { text: "Tem uma proposta ou dúvida?", label: "Escrever mensagem" },
      about: { text: "Prefere saber quem sou antes?", label: "Abrir o Sobre" },
      resume: { text: "Quer o currículo?", label: "Ver o currículo" },
      search: { text: "Procurando algo específico?", label: "Buscar (Ctrl K)" },
      shortcuts: { text: "Sabia que existem atalhos de teclado?", label: "Ver atalhos" },
      searchPosts: { text: "Procurando um tema? A busca acha trechos dentro dos posts.", label: "Buscar (Ctrl K)" },
      messageProjects: { text: "Gostou de algum projeto? Me conta o que achou.", label: "Escrever mensagem" },
      resumeContact: { text: "Prefere ler antes de escrever? O currículo está a um clique.", label: "Ver o currículo" },
      projectsResume: { text: "Quer ver isso na prática? Os projetos têm demonstração e código.", label: "Ver projetos" },
    },
  },
  language: {
    label: "Idioma",
    change: "Mudar o idioma",
  },
};

/** The shape every language must have: the same keys, each a string (or a function returning one). */
type Widen<T> = {
  [K in keyof T]: T[K] extends string ? string : T[K] extends (...args: infer A) => string ? (...args: A) => string : Widen<T[K]>;
};
export type Messages = Widen<typeof ptBR>;
