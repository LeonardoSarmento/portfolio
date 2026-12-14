import { ABOUT_ALT_MAX, ABOUT_PHOTOS_MAX } from "@portfolio/db/schema/about-media";
import { z } from "zod";

export { ABOUT_ALT_MAX, ABOUT_PHOTOS_MAX };

export const aboutPhotoId = z.object({ id: z.uuid() });

export const aboutPhotoAlt = z.object({
  id: z.uuid(),
  alt: z.string().trim().max(ABOUT_ALT_MAX, `No máximo ${ABOUT_ALT_MAX} caracteres`),
});

export const aboutPhotoMove = z.object({
  id: z.uuid(),
  direction: z.enum(["earlier", "later"]),
});
