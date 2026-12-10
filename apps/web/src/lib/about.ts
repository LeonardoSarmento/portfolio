/**
 * What the About page says. The one place to edit it: a `null` is a fact the author has not given
 * yet and the page shows it as a [PLACEHOLDER], never an invented value (docs: Design → Conteúdo
 * real). A link with no `href` is shown as text, not as a link that goes nowhere. The facts below
 * come from the author's current site (leosarmento.com), in their own words.
 *
 * The résumé (/curriculo) is built from this file and from the projects, so adding a timeline item
 * or a project is all it takes to grow it: nothing is written twice.
 */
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

const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

/** "2024-02" → "Fev 2024". */
export function formatMonth(month: string) {
  const [year, m] = month.split("-");
  return `${MONTHS[Number(m) - 1] ?? m} ${year}`;
}

/** "Fev 2024 – hoje" (or "Fev 2023 – Fev 2024"). */
export function formatPeriod(item: Pick<TimelineItem, "start" | "end">, present = "hoje") {
  return `${formatMonth(item.start)} – ${item.end ? formatMonth(item.end) : present}`;
}

export const ABOUT = {
  name: "Leonardo Sarmento",
  headline: "Oi, eu sou o Leonardo",
  /** One line for the list: what the author does and is focused on now. */
  tagline: "Desenvolvedor de Software · React, React Native e TypeScript" as string | null,
  /** The availability badge: the kind of work the author is open to. */
  availableFor: "trabalhos freelancer, PJ e afins" as string | null,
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
  /** `color` is the marker dot of the design (board 14), one per tool. */
  tools: [
    { name: "TanStack", note: "rotas, dados, listas", color: "#4ade80" },
    { name: "TypeScript", note: "tipos de ponta a ponta", color: "#7dd3fc" },
    { name: "React", note: "web e mobile (React Native, Expo)", color: "#f472b6" },
    { name: "Node.js", note: "APIs REST", color: "#fb923c" },
    { name: "Hono", note: "API deste site, no edge", color: "#fbbf24" },
    { name: "Cloudflare", note: "deploy e banco deste site", color: "#d2a8ff" },
  ] as Array<{ name: string; note: string; color: string }>,
  timeline: [
    {
      kind: "work",
      start: "2024-02",
      end: null,
      title: "Desenvolvedor de Software",
      place: "IEL",
      location: "Vitória, ES · híbrido",
      notes: [
        "Frontend e aplicativos mobile com React, React Native, TypeScript, Expo e TanStack.",
        "Participou de chamadas com 3 empresas e do desenvolvimento de 4 projetos, garantindo mais de R$ 1 mi em financiamento.",
      ],
    },
    {
      kind: "education",
      start: "2023-11",
      end: "2024-09",
      title: "Pós-graduação em Arquitetura e Soluções de Software",
      place: "XP Educação",
      notes: ["Ciclo de vida de projetos de software, arquitetura de software e de soluções baseadas em nuvem."],
    },
    {
      kind: "work",
      start: "2023-02",
      end: "2024-02",
      title: "Desenvolvedor de Software",
      place: "FAPES",
      location: "Vitória, ES · híbrido",
      notes: [
        "Frontend e aplicativos mobile em equipe multifuncional, em ambiente ágil.",
        "Participou de chamadas com 3 empresas e do desenvolvimento de 3 projetos, garantindo mais de R$ 200 mil em financiamento.",
      ],
    },
    {
      kind: "education",
      start: "2014-02",
      end: "2021-08",
      title: "Bacharelado em Engenharia Civil",
      place: "Faculdade UCL",
      location: "Serra, ES",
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
  },
};
