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

/** Who the site is about and what it is: on every page, so a crawler or an AI assistant can name the author. */
export function siteJsonLd(options: { name: string; description: string; locale: Locale }) {
  return jsonLd({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#author`,
        name: options.name,
        url: SITE_URL,
        jobTitle: "Software Developer",
        image: SOCIAL_IMAGE.url,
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
