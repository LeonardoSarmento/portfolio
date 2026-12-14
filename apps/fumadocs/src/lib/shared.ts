import { createGetUrl } from "fumadocs-core/source";

export const appName = "Portfólio · Docs";
export const docsRoute = "/docs";
export const docsImageRoute = "/og/docs";

export const gitConfig = {
  user: "LeonardoSarmento",
  repo: "portfolio",
  branch: "v2",
};

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { slugs: Array<string>; locale?: string }) {
  const segments = [...page.slugs, "image.webp"];

  return { segments, url: getImageUrl(segments, page.locale) };
}
