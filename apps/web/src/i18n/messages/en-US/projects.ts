import type { Messages } from "../pt-BR";

export const projects: Messages["projects"] = {
  demo: "Demo ↗",
  code: "Code ↗",
  live: "Live",
  role: "Role",
  year: "Year",
  client: "Client",
  status: "Status",
  sheetIntro: "Quick fact sheet of the project. The full case study stays in the reader.",
  fact: "Fact sheet",
  stack: "Stack",
  readCase: "Read the case study",
  demoShort: "Demo ↗",
  github: "GitHub ↗",
  intro: (count) => (count === 1 ? "The project has a story behind it. Pick it to see the result." : `Each of the ${count} projects has a story behind it. Pick one to see the result.`),
  introEmpty: "The projects are still on their way.",
  all: "All projects",
  list: "Project list",
  searchPlaceholder: "Search projects",
  noneFiltered: "No project with this filter.",
  none: "No projects yet.",
};
