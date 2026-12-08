/**
 * Simulated data for the parts of the design that have no backend yet (counts, read state, covers,
 * attachments, versions...). One place, so nothing invented hides inside a component and every
 * piece can be swapped for the real source later. Real data (posts, labels, projects) never
 * comes from here.
 */

/** Label dot colours of the design, cycled over the real labels in order. */
export const LABEL_COLORS = ["#4ade80", "#7dd3fc", "#fbbf24", "#f472b6", "#a78bfa", "#fb923c"] as const;

/** Folder counts the API does not provide yet. */
export const MOCK_COUNTS = { archive: 24, drafts: 2 } as const;

/** The account shown in the sidebar footer when nobody is signed in is not shown at all; this is the signed-in placeholder. */
export const MOCK_ACCOUNT = { initials: "LS", name: "Leonardo", email: "[seu@email.com]" } as const;

export type MockAttachment = { name: string; size: string; kind: "code" | "image" };

/** Every post carries the same two simulated attachments, so the attachment sheet is reachable. */
export function mockAttachments(_slug: string): Array<MockAttachment> {
  return [
    { name: "greeting.ts", size: "2 KB", kind: "code" },
    { name: "diagrama.png", size: "84 KB", kind: "image" },
  ];
}

/** The big words on a post cover: the first word of the subject, with a full stop. */
export function mockCoverText(subject: string) {
  const first = subject.split(/[\s:,—-]+/).find((w) => w.length > 2) ?? "Post";
  return `${first}.`;
}
