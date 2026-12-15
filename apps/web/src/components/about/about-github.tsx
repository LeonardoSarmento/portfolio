import { LANGUAGE_COLORS, section } from "@/components/about/about-styles";
import { siteNow } from "@/lib/dates";
import { ABOUT } from "@/lib/about";
import { useT } from "@/i18n/react";
import { useGithub } from "@/lib/github";

export function AboutGithub() {
  const t = useT();
  const github = useGithub();
  return (
    <section id="github" className="scroll-mt-6" aria-label={t("about.sectionGithub")}>
      <div className="mb-4 flex items-baseline">
        <h2 className={`${section} mb-0 flex-1`}>{t("about.sectionGithub")}</h2>
        {ABOUT.links.github ? <a href={ABOUT.links.github} target="_blank" rel="noopener noreferrer" className="text-signal-soft text-[13px] hover:underline">@{github.user} ↗︎</a> : null}
      </div>
      <div className="border-line bg-card mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[14px] border px-5 py-4">
        <div><b className="font-display text-2xl font-extrabold tabular-nums">{github.publicRepos}</b> <span className="text-dim text-[13px]">{t("about.publicRepos")}</span></div>
        <div><b className="font-display text-2xl font-extrabold tabular-nums">{siteNow().year - github.since}+</b> <span className="text-dim text-[13px]">{t("about.yearsOnGithub")}</span></div>
        <div className="flex min-w-[200px] flex-1 flex-col gap-1.5" role="group" aria-label={t("about.repoLanguages")}>
          <div className="flex h-2 overflow-hidden rounded-full">
            {github.languages.map(([name, count], i) => (
              <span key={name} title={`${name}: ${count}`} style={{ flexGrow: count, background: LANGUAGE_COLORS[i % LANGUAGE_COLORS.length] }} />
            ))}
          </div>
          <div className="text-dim flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
            {github.languages.map(([name, count], i) => (
              <span key={name} className="inline-flex items-center gap-1.5"><i aria-hidden="true" className="size-2 rounded-full" style={{ background: LANGUAGE_COLORS[i % LANGUAGE_COLORS.length] }} />{name} {count}</span>
            ))}
          </div>
        </div>
      </div>
      <ul className="m-0 grid list-none gap-3 p-0 @2xl:grid-cols-2">
        {github.repos.map((repo) => (
          <li key={repo.name} className="border-line bg-card flex min-w-0 flex-col gap-2 rounded-[14px] border p-4">
            <div className="flex items-baseline gap-2">
              <a href={repo.url} target="_blank" rel="noopener noreferrer" className="font-display min-w-0 flex-1 truncate text-[15px] font-extrabold hover:underline">{repo.name}</a>
              {repo.stars > 0 ? <span className="text-dim text-xs tabular-nums" title={t("about.stars")}>★ {repo.stars}</span> : null}
            </div>
            <p className="text-soft m-0 text-[13px] leading-normal">{repo.about}</p>
            <div className="text-dim mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs">
              <span>{repo.language}</span>
              {repo.demo ? <a href={repo.demo} target="_blank" rel="noopener noreferrer" className="text-signal-soft hover:underline">{t("projects.demo")}</a> : null}
            </div>
          </li>
        ))}
      </ul>
      <p className="text-faint m-0 mt-3 text-xs">{github.note}</p>
    </section>
  );
}
