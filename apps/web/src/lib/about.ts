/**
 * What the About page says. The one place to edit it: a `null` is a fact the author has not given
 * yet and the page shows it as a [PLACEHOLDER], never an invented value (docs: Design → Conteúdo
 * real). A link with no `href` is shown as text, not as a link that goes nowhere. The facts below
 * come from the author's current site (leosarmento.com), their Lattes résumé (dates and employer of
 * each job, projects, languages) and their LinkedIn profile (summary, achievements, technologies),
 * in their own words (the LinkedIn text translated to Portuguese).
 *
 * The résumé (/curriculo) is built from this file and from the projects, so adding a timeline item
 * or a project is all it takes to grow it: nothing is written twice.
 */
import { DEFAULT_LOCALE } from "@/i18n/config";
import type { Locale } from "@/i18n/config";


export type TimelineItem = {
  /** Work goes under "Experiência profissional" in the résumé, education under "Formação". */
  kind: "work" | "education";
  /** "YYYY-MM": the period shown ("Fev 2024 – hoje") is derived from start and end. */
  start: string;
  /** "YYYY-MM", or null while it is going on: that item gets the green dot. */
  end: string | null;
  title: string;
  place: string;
  /** City and arrangement, shown after the place: "Vitória, ES · híbrido". */
  location?: string;
  notes: Array<string>;
};

const MONTHS: Record<Locale, ReadonlyArray<string>> = {
  "pt-BR": ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"],
  "en-US": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  "zh-CN": ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
};

/** "2024-02" → "Fev 2024" (pt-BR), "Feb 2024", "2024年2月". */
export function formatMonth(month: string, locale: Locale = DEFAULT_LOCALE) {
  const [year, m] = month.split("-");
  const name = MONTHS[locale][Number(m) - 1] ?? m;
  return locale === "zh-CN" ? `${year}年${name}` : `${name} ${year}`;
}

/** "Fev 2024 – hoje" (or "Fev 2023 – Fev 2024"). */
export function formatPeriod(item: Pick<TimelineItem, "start" | "end">, present = "hoje", locale: Locale = DEFAULT_LOCALE) {
  return `${formatMonth(item.start, locale)} – ${item.end ? formatMonth(item.end, locale) : present}`;
}

/** A research and development project, from the Lattes résumé. */
export type RdProject = {
  title: string;
  /** "2024 – 2026". */
  years: string;
  /** Sort key: the year it started. */
  since: number;
  /** The company it was certified or run for, when the résumé says so. */
  client?: string;
  role: "Coordenador" | "Integrante";
  summary: string;
};

export const ABOUT = {
  name: "Leonardo Sarmento",
  headline: "Oi, eu sou o Leonardo",
  /** One line for the list: what the author does and is focused on now. */
  tagline: "Desenvolvedor de Software · React, React Native e TypeScript" as string | null,
  /** The availability badge: the kind of work the author is open to. */
  availableFor: "trabalhos freelancer, PJ e afins" as string | null,
  intro:
    "Engenheiro de software full-stack, com foco em React, React Native, TypeScript e NestJS. Tenho experiência em aplicações web e mobile escaláveis, arquiteturas offline-first, integrações Bluetooth (BLE), dashboards corporativos e PWAs de alto desempenho. Atuei em projetos de cinco organizações, apoiando iniciativas que garantiram mais de R$ 1,4 mi em financiamento. Me interesso por arquitetura de software, código limpo, experiência do usuário e soluções de tecnologia guiadas pelo negócio." as
      | string
      | null,
  /** The short "Foco" cell. */
  focus: "Frontend e mobile, com arquitetura em nuvem" as string | null,
  /** The "No que trabalho" card. */
  work: "Atualmente trabalho em um projeto de React Native voltado para a saúde ocupacional, que envolve coleta de dados via sensores Bluetooth e apresentação de gráficos em tempo real. Também participei do desenvolvimento de um sistema de gestão para empresas do setor de saúde, voltado à análise de dados de saúde mental de colaboradores." as
    | string
    | null,
  /** Month the first software job started, for "N anos de experiência". */
  careerStart: "2023-02",
  /** `color` is the marker dot of the design (board 14), one per tool. */
  tools: [
    { name: "TanStack", note: "rotas, dados, listas", color: "#4ade80" },
    { name: "TypeScript", note: "tipos de ponta a ponta", color: "#7dd3fc" },
    { name: "React", note: "web e mobile (React Native, Expo)", color: "#f472b6" },
    { name: "Node.js", note: "APIs REST", color: "#fb923c" },
    { name: "Hono", note: "API deste site, no edge", color: "#fbbf24" },
    { name: "Cloudflare", note: "deploy e banco deste site", color: "#d2a8ff" },
  ] as Array<{ name: string; note: string; color: string }>,
  /** Technologies the author lists on Lattes; the résumé's "Competências" starts from these. */
  skills: [
    "React.js",
    "TypeScript",
    "React Native",
    "Expo",
    "NestJS",
    "TanStack Query",
    "TanStack Router",
    "TanStack Table",
    "Redux Toolkit",
    "Zod",
    "React Hook Form",
    "SQLite",
    "TypeORM",
    "Bluetooth (BLE)",
    "REST APIs",
    "BPMN",
    "Azure",
    "Metodologias ágeis",
    "Arquitetura de software",
  ] as Array<string>,
  languages: [
    { name: "Português", level: "compreende, fala, lê e escreve bem" },
    { name: "Inglês", level: "compreende e lê bem; fala e escreve razoavelmente" },
    { name: "Espanhol", level: "compreende razoavelmente; fala, lê e escreve pouco" },
  ] as Array<{ name: string; level: string }>,
  rdProjects: [
    {
      title: "Inovação eco-eficiente: estudos para produção de veículos movidos por combustíveis sustentáveis",
      years: "2024 – 2026",
      since: 2024,
      role: "Coordenador",
      summary: "Plataforma de simulação que ajuda a decidir o veículo mais adequado, considerando geografia, infraestrutura energética, trânsito regional e preferências de trajeto.",
    },
    {
      title: "Sistema de gerenciamento de processos BPMN e renderizador de formulário dinâmico",
      years: "2024 – 2025",
      since: 2024,
      client: "H3AVEN LTDA",
      role: "Integrante",
      summary: "Sistema para gerenciar processos BPMN e aplicação web que gera um formulário visual a partir dos dados recebidos.",
    },
    {
      title: "Sistema de gestão e monitoramento de EPIs",
      years: "2023 – 2024",
      since: 2023,
      client: "Binahki Soluções Tecnológicas LTDA",
      role: "Integrante",
      summary: "Monitoramento de riscos de segurança em campo a partir dos dados coletados pela vestimenta multissensorial, para apoiar a decisão dos profissionais de segurança e saúde do trabalho.",
    },
    {
      title: "Vestimenta multissensorial preditiva de risco: dispositivo multissensor sem fio",
      years: "2023 – 2024",
      since: 2023,
      client: "ArcelorMittal Brasil S.A.",
      role: "Integrante",
      summary: "Vestimenta com até seis sensores que alerta o colaborador quando os níveis saem do normal e envia os dados a uma central de controle.",
    },
  ] as Array<RdProject>,
  timeline: [
    {
      kind: "work",
      start: "2025-04",
      end: null,
      title: "Desenvolvedor de Software PL",
      place: "Instituto SENAI de Tecnologia – Eficiência Operacional",
      notes: [
        "Entrega de projetos estratégicos em ambiente ágil, alinhando objetivos de negócio e implementação técnica.",
        "Levantamento, refinamento e validação de requisitos com as partes interessadas, transformando necessidades complexas em soluções práticas e escaláveis.",
        "Evolução de aplicações existentes: usabilidade, desempenho e experiência do usuário.",
        "Tecnologias: React.js, TypeScript, TanStack Query, NestJS, metodologias ágeis e arquitetura de software.",
      ],
    },
    {
      kind: "work",
      start: "2024-03",
      end: "2025-04",
      title: "Desenvolvedor de Software",
      place: "IEL (programa Inova Talentos)",
      location: "Vitória, ES · híbrido",
      notes: [
        "Frontend e aplicativos mobile com React, React Native, TypeScript, Expo e TanStack.",
        "Entre fev/2023 e abr/2025 (FAPES e IEL): participou de chamadas com 5 empresas e do desenvolvimento de 5 projetos, garantindo mais de R$ 1,4 mi em financiamento.",
        "Entre fev/2023 e abr/2025: 2 aplicativos mobile offline-first com dispositivos Bluetooth e sincronização de dados offline (React Native, Expo, SQLite, TypeORM).",
        "Entre fev/2023 e abr/2025: micro-frontend para gerenciar e compartilhar BPMN entre sistemas e 2 PWAs com tabelas e dashboards com estado na URL (React, TanStack Router, Query e Table, Vite).",
      ],
    },
    {
      kind: "education",
      start: "2023-11",
      end: "2024-09",
      title: "Especialização em Arquitetura de Software e Soluções",
      place: "XP Educação",
      notes: [
        "Ciclo de vida de projetos de software, arquitetura de software e de soluções baseadas em nuvem.",
        "Trabalho de conclusão: projeto arquitetural de registro de dados em áreas de risco.",
      ],
    },
    {
      kind: "work",
      start: "2023-02",
      end: "2024-03",
      title: "Desenvolvedor de Software",
      place: "FAPES (bolsista)",
      location: "Vitória, ES · híbrido",
      notes: [
        "Frontend e aplicativos mobile em equipe multifuncional, em ambiente ágil, com entregas no prazo e dentro do orçamento (Azure).",
        "Levantamento de requisitos e funcionalidades com as partes interessadas.",
      ],
    },
    {
      kind: "education",
      start: "2014-02",
      end: "2021-08",
      title: "Bacharelado em Engenharia Civil",
      place: "Faculdade do Centro Leste (UCL)",
      location: "Serra, ES",
      notes: ["Trabalho de conclusão: análise comparativa em vigas simples e mistas submetidas à flexão simples."],
    },
    {
      kind: "work",
      start: "2021-02",
      end: "2021-06",
      title: "Laboratorista (estágio)",
      place: "LABMATERIAIS",
      location: "Serra, ES",
      notes: ["Ensaios de resistência à compressão do concreto: concretagem em obra, ensaio de abatimento, desmoldagem, armazenamento dos corpos de prova e certificados de teste."],
    },
  ] as Array<TimelineItem>,
  /**
   * How the author works on the team's projects, summarised from the work GitHub account's repositories
   * (snapshot of 2026-12-11): dependencies, folder structure, CI/CD workflows and commit history. It names
   * technologies, patterns and flows only: no client, product or repository of the employer is named.
   */
  practices: {
    snapshot: "2026-12-11",
    /** What the history adds up to: about 20 repositories, 1,600+ commits and 140+ merged pull requests. */
    summary: "Em cerca de 20 repositórios da equipe, com mais de 1.600 commits e mais de 140 pull requests integrados, atuo principalmente no front-end e também no mobile e no back-end.",
    /** The same facts as three dense lines for the résumé (it must stay within two pages and about 900 words). */
    resume: [
      { label: "Padrões e arquitetura", text: "NestJS e TypeORM em camadas (casos de uso, DTOs, guards), exceções de domínio, acesso por papéis e escopo por empresa, consentimento LGPD, monorepo com pnpm e decisões registradas em ADRs." },
      { label: "Qualidade", text: "Jest, Playwright e cobertura de testes; ESLint, Prettier, oxlint e checagem de tipos em cada pull request; SonarQube." },
      { label: "Fluxo de entrega", text: "Branches develop, staging e main com pull requests e commits convencionais; semantic-release; GitHub Actions; deploy por GitOps (Docker e Kustomize) com promoção manual para produção." },
    ] as Array<{ label: string; text: string }>,
    groups: [
      {
        title: "Front-end",
        items: [
          "React e TypeScript com Vite, em aplicações de painéis, formulários longos e relatórios.",
          "TanStack Router com rotas por arquivo e áreas autenticadas por papel; TanStack Query para dados do servidor e TanStack Table para tabelas.",
          "Formulários com React Hook Form e validação com Zod, compartilhando o contrato com a API.",
          "Interface com Tailwind, shadcn/ui e Radix; gráficos com Recharts; PDFs e planilhas gerados no navegador.",
        ],
      },
      {
        title: "Mobile e integrações",
        items: [
          "React Native com Expo, banco local (SQLite com TypeORM e migrações) e sincronização para uso offline.",
          "Leitura de sensores por Bluetooth Low Energy, com tratamento das permissões do Android.",
          "Angular em um painel de monitoramento com mapa.",
        ],
      },
      {
        title: "Back-end e arquitetura",
        items: [
          "NestJS com TypeORM em camadas: casos de uso, serviços, DTOs, guards e presenters; exceções de domínio tratadas por um filtro global.",
          "Acesso por papéis e escopo por empresa, e consentimento legal (LGPD) versionado.",
          "Monorepo com pnpm, autenticação com Better Auth e decisões de arquitetura registradas em ADRs.",
        ],
      },
      {
        title: "Qualidade",
        items: [
          "Testes unitários e de integração com Jest e testes ponta a ponta com Playwright, com relatório de cobertura.",
          "ESLint, Prettier e oxlint, checagem de tipos e build em cada pull request; SonarQube nas análises do back-end.",
        ],
      },
      {
        title: "Fluxo de entrega",
        items: [
          "Branches develop, staging e main, com pull requests e commits convencionais (feat, fix, refactor, chore).",
          "Versão e changelog automáticos com semantic-release a cada integração na staging.",
          "CI no GitHub Actions: lint, tipos, build, testes e migrações do banco antes de integrar.",
          "Deploy por GitOps: imagem Docker versionada, tag atualizada no repositório de infraestrutura (Kustomize) e promoção manual da homologação para a produção.",
          "Documentação viva (docs e ADRs) e regras do projeto para agentes de IA (AGENTS.md).",
        ],
      },
    ] as Array<{ title: string; items: Array<string> }>,
  },
  /**
   * What the public GitHub profile shows (a snapshot of 2026-12-11, taken from the GitHub API): the
   * repositories worth opening, the languages of the author's own repositories and the totals. The
   * author has no pull requests or issues in other people's repositories, so nothing here claims it.
   */
  github: {
    user: "LeonardoSarmento",
    since: 2022,
    publicRepos: 23,
    snapshot: "2026-12-11",
    /** Own repositories by main language (forks and the profile README left out). */
    languages: [["TypeScript", 14], ["C#", 4], ["Python", 1], ["JavaScript", 1], ["CSS", 1]] as Array<[string, number]>,
    repos: [
      { name: "portfolio", about: "Este site: o portfólio como caixa de e-mail, com posts, projetos e currículo.", language: "TypeScript", stars: 4, url: "https://github.com/LeonardoSarmento/portfolio", demo: "https://leosarmento.com" },
      { name: "dynamic-form", about: "Componente de formulário com vários tipos de campo, validações e tipagem de ponta a ponta.", language: "TypeScript", stars: 0, url: "https://github.com/LeonardoSarmento/dynamic-form", demo: "https://dynamicform.leosarmento.com" },
      { name: "data-table", about: "DataTable robusto e personalizável, com filtros, paginação e ordenação.", language: "TypeScript", stars: 1, url: "https://github.com/LeonardoSarmento/data-table", demo: "https://datatable.leosarmento.com" },
      { name: "all-around-front", about: "Template completo para aplicações front-end.", language: "TypeScript", stars: 0, url: "https://github.com/LeonardoSarmento/all-around-front", demo: "https://template.leosarmento.com/" },
      { name: "games", about: "Coleção de jogos clássicos e modernos para a web, com TypeScript, shadcn/ui e motion.", language: "TypeScript", stars: 0, url: "https://github.com/LeonardoSarmento/games", demo: "https://games.leosarmento.com" },
      { name: "table-use-case", about: "Tabela gerenciada por parâmetros de URL.", language: "TypeScript", stars: 0, url: "https://github.com/LeonardoSarmento/table-use-case", demo: "https://tables.leosarmento.com/" },
      { name: "routing-use-case", about: "Roteamento e gerenciamento de estado aplicados a um projeto.", language: "TypeScript", stars: 0, url: "https://github.com/LeonardoSarmento/routing-use-case", demo: "https://routing.leosarmento.com" },
      { name: "i18n-use-case", about: "Internacionalização (i18n) aplicada a um projeto.", language: "TypeScript", stars: 1, url: "https://github.com/LeonardoSarmento/i18n-use-case", demo: "https://i18n.leosarmento.com" },
      { name: "nest_boilerplate", about: "Base em Nest.js com login por JWT e cookie, papéis (ADMIN e USER) e usuários.", language: "TypeScript", stars: 0, url: "https://github.com/LeonardoSarmento/nest_boilerplate", demo: null },
      { name: "nextjs-trpc-prisma-nextauth-use-case", about: "Caso de uso full-stack com Next.js, tRPC, Prisma e NextAuth.", language: "TypeScript", stars: 0, url: "https://github.com/LeonardoSarmento/nextjs-trpc-prisma-nextauth-use-case", demo: null },
      { name: "setup-front-project", about: "Configuração pronta de projeto front-end, para começar com a casa em ordem.", language: "TypeScript", stars: 0, url: "https://github.com/LeonardoSarmento/setup-front-project", demo: null },
      { name: "generator-mega-sena", about: "Ferramenta em Python que analisa os resultados da Mega-Sena e gera combinações de jogos.", language: "Python", stars: 1, url: "https://github.com/LeonardoSarmento/generator-mega-sena", demo: null },
    ] as Array<{ name: string; about: string; language: string; stars: number; url: string; demo: string | null }>,
  },
  role: "Desenvolvedor de Software PL no Instituto SENAI de Tecnologia – Eficiência Operacional" as string | null,
  city: "Vitória, ES" as string | null,
  links: {
    github: "https://github.com/LeonardoSarmento" as string | null,
    linkedin: "https://linkedin.com/in/leonardo-araujo-sarmento" as string | null,
    instagram: "https://instagram.com/leonardo.a.sarmento" as string | null,
    email: "leonardo.a.sarmento@gmail.com" as string | null,
  },
};
