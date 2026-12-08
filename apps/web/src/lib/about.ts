/**
 * What the About page says. The one place to edit it: a `null` is a fact the author has not given
 * yet and the page shows it as a [PLACEHOLDER], never an invented value (docs: Design → Conteúdo
 * real). A link with no `href` is shown as text, not as a link that goes nowhere.
 */
export const ABOUT = {
  name: "Leonardo Sarmento",
  headline: "Oi, eu sou o Leonardo",
  /** One line for the list: what the author does and is focused on now. */
  tagline: null as string | null,
  /** The availability badge: the kind of work the author is open to. */
  availableFor: null as string | null,
  intro: null as string | null,
  focus: null as string | null,
  /** The tools this very site is built with. */
  tools: ["TanStack", "TypeScript", "Hono", "Cloudflare"],
  timeline: [] as Array<{ year: string; title: string; note: string }>,
  role: null as string | null,
  city: null as string | null,
  links: {
    github: null as string | null,
    linkedin: null as string | null,
    resume: null as string | null,
  },
};
