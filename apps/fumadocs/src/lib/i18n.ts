import { defineI18n } from "fumadocs-core/i18n";

export const i18n = defineI18n({
  defaultLanguage: "pt",
  languages: ["pt", "en"],
  // Serve the default language without a prefix: `/docs`, not `/pt/docs`.
  hideLocale: "default-locale",
});
