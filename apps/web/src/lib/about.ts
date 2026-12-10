/**
 * What the About page says. The one place to edit it: a `null` is a fact the author has not given
 * yet and the page shows it as a [PLACEHOLDER], never an invented value (docs: Design → Conteúdo
 * real). A link with no `href` is shown as text, not as a link that goes nowhere. The facts below
 * come from the author's current site (leosarmento.com), in their own words.
 */
export type TimelineItem = {
  /** "Fev 2024 – hoje": shown to the left of the line. */
  period: string;
  title: string;
  place: string;
  /** The item that is going on now gets the green dot. */
  current?: boolean;
  notes: Array<string>;
};

export const ABOUT = {
  name: "Leonardo Sarmento",
  headline: "Oi, eu sou o Leonardo",
  /** One line for the list: what the author does and is focused on now. */
  tagline: "Desenvolvedor de Software · React, React Native e TypeScript" as string | null,
  /** The availability badge: the kind of work the author is open to (not on the old site: still to say). */
  availableFor: null as string | null,
  intro:
    "Sou Desenvolvedor de Software no Instituto SENAI de Tecnologia — Eficiência Operacional, com experiência em desenvolver aplicações web e mobile para diversos clientes. Minha especialidade inclui ReactJs, React Native e TypeScript no frontend, além de integração com APIs REST usando Node.js." as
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
  /** How fast the author answers messages (still to say). */
  responseTime: null as string | null,
  tools: [
    { name: "TanStack", note: "rotas, dados, listas" },
    { name: "TypeScript", note: "tipos de ponta a ponta" },
    { name: "React", note: "web e mobile (React Native, Expo)" },
    { name: "Node.js", note: "APIs REST" },
    { name: "Hono", note: "API deste site, no edge" },
    { name: "Cloudflare", note: "deploy e banco deste site" },
  ] as Array<{ name: string; note: string }>,
  timeline: [
    {
      period: "Fev 2024 – hoje",
      title: "Desenvolvedor de Software",
      place: "IEL · Vitória, ES · híbrido",
      current: true,
      notes: [
        "Frontend e aplicativos mobile com React, React Native, TypeScript, Expo e TanStack.",
        "Participou de chamadas com 3 empresas e do desenvolvimento de 4 projetos, garantindo mais de R$ 1 mi em financiamento.",
      ],
    },
    {
      period: "Nov 2023 – Set 2024",
      title: "Pós-graduação em Arquitetura e Soluções de Software",
      place: "XP Educação",
      notes: ["Ciclo de vida de projetos de software, arquitetura de software e de soluções baseadas em nuvem."],
    },
    {
      period: "Fev 2023 – Fev 2024",
      title: "Desenvolvedor de Software",
      place: "FAPES · Vitória, ES · híbrido",
      notes: [
        "Frontend e aplicativos mobile em equipe multifuncional, em ambiente ágil.",
        "Participou de chamadas com 3 empresas e do desenvolvimento de 3 projetos, garantindo mais de R$ 200 mil em financiamento.",
      ],
    },
    {
      period: "Fev 2014 – Ago 2021",
      title: "Bacharelado em Engenharia Civil",
      place: "Faculdade UCL · Serra, ES",
      notes: ["Atividades de controle tecnológico do concreto: ensaios de resistência à compressão, desmoldagem de corpos de prova e certificados de teste."],
    },
  ] as Array<TimelineItem>,
  role: "Desenvolvedor de Software no Instituto SENAI de Tecnologia" as string | null,
  city: "Vitória, ES" as string | null,
  links: {
    github: "https://github.com/LeonardoSarmento" as string | null,
    linkedin: "https://linkedin.com/in/leonardo-araujo-sarmento" as string | null,
    instagram: "https://instagram.com/leonardo.a.sarmento" as string | null,
    email: "leonardo.a.sarmento@gmail.com" as string | null,
    /** There is no résumé file yet: the button stays a placeholder. */
    resume: null as string | null,
  },
};
