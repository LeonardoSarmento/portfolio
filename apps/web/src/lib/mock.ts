/**
 * What the design draws that is not data: the colours of the label dots and the words on a cover. Nothing here is
 * invented information (counts, accounts, attachments): those come from the API or are not shown. Real data (posts,
 * labels, projects) never comes from here.
 */

/** Label dot colours of the design, cycled over the real labels in order. */
export const LABEL_COLORS = ["#4ade80", "#7dd3fc", "#fbbf24", "#f472b6", "#a78bfa", "#fb923c"] as const;

/** The big words on a post cover: the first word of the subject, with a full stop. */
export function mockCoverText(subject: string) {
  const first = subject.split(/[\s:,—-]+/).find((w) => w.length > 2) ?? "Post";
  return `${first}.`;
}
