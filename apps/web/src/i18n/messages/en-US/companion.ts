import type { Messages } from "../pt-BR";

export const companion: Messages["companion"] = {
  label: "Companion",
  botHint: "Companion. Tap for a new tip.",
  previous: "Previous tip",
  next: "Next tip",
  recommend: "I RECOMMEND",
  recommendation: (kind, title) => `Recommendation (${kind}): ${title}`,
  tips: {
    posts: { text: "I wrote a few posts here. Want to read them?", label: "Read the posts" },
    projects: { text: "Want to see what I built?", label: "See projects" },
    message: { text: "Got a proposal or a question?", label: "Write a message" },
    about: { text: "Rather know who I am first?", label: "Open About" },
    resume: { text: "Want the résumé?", label: "See the résumé" },
    search: { text: "Looking for something specific?", label: "Search (Ctrl K)" },
    shortcuts: { text: "Did you know there are keyboard shortcuts?", label: "See shortcuts" },
    searchPosts: { text: "Looking for a topic? Search finds passages inside the posts.", label: "Search (Ctrl K)" },
    messageProjects: { text: "Liked a project? Tell me what you thought.", label: "Write a message" },
    resumeContact: { text: "Prefer to read before writing? The résumé is one click away.", label: "See the résumé" },
    projectsResume: { text: "Want to see it in practice? The projects have a demo and code.", label: "See projects" },
  },
};
