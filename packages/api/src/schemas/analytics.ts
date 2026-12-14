import { z } from "zod";

const target = z
  .string()
  .min(1)
  .max(120)
  // A slug ("ola-mundo") or a screen's path ("/", "/sobre"): lowercase, digits and - _ . / only.
  .regex(/^\/?([a-z0-9][a-z0-9\-_/.]*)?$/, "target");

/** What the site's own script reports about a visit (public: visitors have no account). */
export const trackInput = z.object({
  type: z.enum(["view", "read", "time", "click", "conversion", "vital", "nav", "action"]),
  targetKind: z.enum(["post", "project", "page"]),
  target,
  /** Random per tab session; only ties one visit's events together. */
  session: z.string().min(8).max(64).regex(/^[A-Za-z0-9_-]+$/),
  value: z.number().int().min(0).max(3_600_000).optional(),
  detail: z.string().trim().max(200).optional(),
  device: z.enum(["mobile", "desktop"]),
});

export type TrackInput = z.infer<typeof trackInput>;

/** The author's reading of the numbers: how many days back, in the author's own time zone. */
export const analyticsRange = z.object({
  days: z.union([z.literal(7), z.literal(30), z.literal(90)]).default(30),
});

export type AnalyticsRange = z.infer<typeof analyticsRange>;
