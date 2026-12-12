import type { AppRouter } from "@portfolio/api/routers/index";
import { useQuery } from "@tanstack/react-query";
import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";
import type { AvatarDefinition } from "open-bot-avatar";

import defaultPortrait from "@/assets/leonardo-avatar.jpg";
import { ABOUT } from "@/lib/about";
import { COMPANION } from "@/lib/avatar-definition";
import { useTRPC } from "@/utils/trpc";

type Trpc = TRPCOptionsProxy<AppRouter>;

/** The author's settings, public (the About page, the cat and the portrait are drawn from them). */
export const settingsOptions = (trpc: Trpc) => trpc.settings.get.queryOptions();

export function useSiteSettings() {
  const trpc = useTRPC();
  return useQuery({ ...settingsOptions(trpc), staleTime: 60_000 }).data ?? null;
}

/** The facts about the author that the settings screen edits; everything else on the About page stays in lib/about.ts. */
export type Profile = {
  name: string;
  headline: string;
  tagline: string | null;
  role: string | null;
  intro: string | null;
  focus: string | null;
  work: string | null;
  availableFor: string | null;
  city: string | null;
  links: { github: string | null; linkedin: string | null; instagram: string | null; email: string | null };
};

/** What the site says when the author has changed nothing: lib/about.ts. */
export const PROFILE_DEFAULTS: Profile = {
  name: ABOUT.name,
  headline: ABOUT.headline,
  tagline: ABOUT.tagline,
  role: ABOUT.role,
  intro: ABOUT.intro,
  focus: ABOUT.focus,
  work: ABOUT.work,
  availableFor: ABOUT.availableFor,
  city: ABOUT.city,
  links: { ...ABOUT.links },
};

type Overrides = Partial<Omit<Profile, "links">> & { links?: Partial<Profile["links"]> };
const filled = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";

/** The author's values over the defaults: a field the author left empty keeps the default. */
export function mergeProfile(overrides: Overrides | null | undefined, defaults: Profile = PROFILE_DEFAULTS): Profile {
  const o = overrides ?? {};
  const pick = <K extends Exclude<keyof Profile, "links">>(key: K): Profile[K] => (filled(o[key]) ? (o[key] as Profile[K]) : defaults[key]);
  const link = (key: keyof Profile["links"]) => (filled(o.links?.[key]) ? o.links![key]! : defaults.links[key]);
  return {
    name: pick("name"),
    headline: pick("headline"),
    tagline: pick("tagline"),
    role: pick("role"),
    intro: pick("intro"),
    focus: pick("focus"),
    work: pick("work"),
    availableFor: pick("availableFor"),
    city: pick("city"),
    links: { github: link("github"), linkedin: link("linkedin"), instagram: link("instagram"), email: link("email") },
  };
}

export function useProfile(): Profile {
  return mergeProfile(useSiteSettings()?.profile as Overrides | undefined);
}

/** The face used for the author: the photo sent in the settings, or the one bundled with the site. */
export function usePortrait(): string {
  return useSiteSettings()?.avatarUrl ?? defaultPortrait;
}

export const DEFAULT_COMPANION_COLOR = "#4ade80";

/** The companion's look: the settings' definition and colour, or the cat in the site's green. */
export function useCompanion(): { definition: AvatarDefinition; color: string } {
  const companion = useSiteSettings()?.companion as { definition: AvatarDefinition; color: string | null } | null | undefined;
  return { definition: companion?.definition ?? COMPANION, color: companion?.color ?? DEFAULT_COMPANION_COLOR };
}

/** The About facts of lib/about.ts with the author's own profile over them: what the résumé is built from. */
export function aboutWithProfile(profile: Profile): typeof ABOUT {
  return {
    ...ABOUT,
    name: profile.name,
    headline: profile.headline,
    tagline: profile.tagline,
    role: profile.role,
    intro: profile.intro,
    focus: profile.focus,
    work: profile.work,
    availableFor: profile.availableFor,
    city: profile.city,
    links: { ...ABOUT.links, ...profile.links },
  };
}
