import { LOCALES } from "@/i18n/config";
import type { Locale } from "@/i18n/config";
import { joinLocale } from "@/i18n/url";
import { SITE_URL } from "@/lib/site";

/** `og:locale` values (language_TERRITORY with an underscore). */
const OG_LOCALE: Record<Locale, string> = { "pt-BR": "pt_BR", "en-US": "en_US", "zh-CN": "zh_CN" };

/** The picture shown when a link to the site is shared (1200 x 630, in `public/`). */
export const SOCIAL_IMAGE = { url: `${SITE_URL}/og.png`, width: "1200", height: "630" };

/** The social profiles of the author, for `sameAs` (the About page keeps the same links). */
export const SAME_AS = [
  "https://github.com/LeonardoSarmento",
  "https://www.linkedin.com/in/leonardo-araujo-sarmento",
  "https://www.instagram.com/leonardo.a.sarmento",
];

/** Title, description and social-card tags of one page. `path` is the router's own (no language prefix). */
export function pageMeta(options: { title: string; description: string; path: string; locale: Locale; type?: "website" | "article"; siteName: string }) {
  const url = `${SITE_URL}${joinLocale(options.path, options.locale)}`;
  return [
    { name: "description", content: options.description },
    { property: "og:site_name", content: options.siteName },
    { property: "og:type", content: options.type ?? "website" },
    { property: "og:title", content: options.title },
    { property: "og:description", content: options.description },
    { property: "og:url", content: url },
    { property: "og:image", content: SOCIAL_IMAGE.url },
    { property: "og:image:width", content: SOCIAL_IMAGE.width },
    { property: "og:image:height", content: SOCIAL_IMAGE.height },
    { property: "og:image:alt", content: options.siteName },
    { property: "og:locale", content: OG_LOCALE[options.locale] },
    ...LOCALES.filter((other) => other !== options.locale).map((other) => ({ property: "og:locale:alternate", content: OG_LOCALE[other] })),
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: options.title },
    { name: "twitter:description", content: options.description },
    { name: "twitter:image", content: SOCIAL_IMAGE.url },
  ];
}

/** A JSON-LD `<script>`. `<` is escaped so the data can never close the tag. */
export function jsonLd(data: Record<string, unknown>) {
  return { type: "application/ld+json", children: JSON.stringify(data).replaceAll("<", "\\u003c") };
}

/** What the author works with, for `knowsAbout`: the same stack the About page and the case studies name. */
export const KNOWS_ABOUT = ["React", "React Native", "Expo", "TypeScript", "Node.js", "REST APIs", "TanStack Query", "TanStack Router", "Redux Toolkit", "Frontend architecture", "Offline-first apps", "Bluetooth (BLE) integration", "BPMN"];

/**
 * Who the site is about and what it is: on every page, so a crawler or an AI assistant can name the author and
 * knows the author takes freelance work (`ProfessionalService`).
 */
export function siteJsonLd(options: { name: string; description: string; locale: Locale; jobTitle: string; offer: string }) {
  return jsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#author`,
        name: options.name,
        url: SITE_URL,
        jobTitle: options.jobTitle,
        description: options.description,
        image: SOCIAL_IMAGE.url,
        address: { "@type": "PostalAddress", addressLocality: "Vitória", addressRegion: "ES", addressCountry: "BR" },
        knowsAbout: KNOWS_ABOUT,
        knowsLanguage: ["pt-BR", "en"],
        sameAs: SAME_AS,
      },
      {
        "@type": "ProfessionalService",
        "@id": `${SITE_URL}/#service`,
        name: `${options.name} · ${options.jobTitle}`,
        url: SITE_URL,
        description: options.offer,
        image: SOCIAL_IMAGE.url,
        provider: { "@id": `${SITE_URL}/#author` },
        founder: { "@id": `${SITE_URL}/#author` },
        areaServed: ["Brazil", "Worldwide"],
        availableLanguage: ["pt-BR", "en"],
        serviceType: ["Web application development", "Mobile application development", "Frontend architecture", "API integration"],
        contactPoint: { "@type": "ContactPoint", contactType: "sales", url: `${SITE_URL}/contato`, availableLanguage: ["pt-BR", "en"] },
        sameAs: SAME_AS,
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#site`,
        url: SITE_URL,
        name: options.name,
        description: options.description,
        inLanguage: options.locale,
        publisher: { "@id": `${SITE_URL}/#author` },
      },
    ],
  });
}

/** A trail of pages (Home > Projects > one project), for the path Google shows under the result. `path`s have no language prefix. */
export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>, locale: Locale) {
  return jsonLd({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, item: `${SITE_URL}${joinLocale(item.path, locale)}` })),
  });
}

/** One case study: a `SoftwareSourceCode` when it has a public repository, a `CreativeWork` otherwise. */
export function projectJsonLd(project: { slug: string; title: string; summary: string; date: string; stack: Array<string>; repo?: string; demo?: string; cover?: string; locale: Locale }) {
  const image = project.cover ? (project.cover.startsWith("/") ? `${SITE_URL}${project.cover}` : project.cover) : SOCIAL_IMAGE.url;
  return jsonLd({
    "@context": "https://schema.org",
    "@type": project.repo ? "SoftwareSourceCode" : "CreativeWork",
    name: project.title,
    headline: project.title,
    description: project.summary,
    url: `${SITE_URL}${joinLocale(`/projetos/${project.slug}`, project.locale)}`,
    image,
    dateCreated: project.date || undefined,
    keywords: project.stack.length > 0 ? project.stack.join(", ") : undefined,
    codeRepository: project.repo,
    sameAs: project.demo,
    // Case studies are written in Portuguese whatever the language of the page.
    inLanguage: "pt-BR",
    author: { "@id": `${SITE_URL}/#author` },
  });
}

/** One post as a `BlogPosting`. */
export function postJsonLd(post: { subject: string; description: string; publishedAt: string | null; updatedAt?: string | null; slug: string; locale: Locale; author: string }) {
  return jsonLd({
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.subject,
    description: post.description,
    datePublished: post.publishedAt ?? undefined,
    dateModified: post.updatedAt ?? post.publishedAt ?? undefined,
    inLanguage: post.locale,
    image: SOCIAL_IMAGE.url,
    url: `${SITE_URL}${joinLocale(`/posts/${post.slug}`, post.locale)}`,
    author: { "@id": `${SITE_URL}/#author`, "@type": "Person", name: post.author, url: SITE_URL },
  });
}

/** Keeps a page out of search results (the author's area and the sign-in). It is not access control. */
export const NO_INDEX = { name: "robots", content: "noindex, nofollow" } as const;
