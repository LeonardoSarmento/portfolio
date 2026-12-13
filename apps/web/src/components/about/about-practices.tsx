import { useT } from "@/i18n/react";
import { useAbout } from "@/lib/about-text";
import { section } from "@/components/about/about-styles";

/** "Como eu trabalho": the technologies, patterns and flows of the team's projects, in groups. */
export function AboutPractices() {
  const t = useT();
  const { practices } = useAbout();
  return (
    <section id="pratica" className="scroll-mt-6" aria-label={t("about.sectionPractice")}>
      <h2 className={section}>{t("about.sectionPractice")}</h2>
      <p className="text-soft m-0 mb-4 leading-relaxed">{practices.summary}</p>
      <div className="grid gap-4 @2xl:grid-cols-2">
        {practices.groups.map((group, index) => (
          <div key={group.title} className={`border-line bg-card rounded-[14px] border p-5 ${index === practices.groups.length - 1 ? "@2xl:col-span-2" : ""}`}>
            <h3 className="font-display m-0 mb-3 text-[15px] font-extrabold">{group.title}</h3>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {group.items.map((item) => (
                <li key={item} className="text-soft flex gap-2 text-[13px] leading-relaxed">
                  <span aria-hidden="true" className="text-signal mt-[7px] size-1.5 flex-none rounded-full bg-current" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
