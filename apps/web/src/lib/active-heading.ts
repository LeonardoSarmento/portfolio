import { useEffect, useState } from "react";

/**
 * The id of the heading nearest the top of the reading column, for a contents list ("Neste e-mail",
 * "Neste projeto", "Nesta página"): all three highlight the section you are in the same way.
 */
export function useActiveHeading(ids: Array<string>) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    // A new list (another project, another post) starts at its first heading.
    setActive(ids[0]);
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => Boolean(e));
    if (els.length === 0) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) {
          setActive(visible.target.id);
        }
      },
      { rootMargin: "0px 0px -70% 0px" },
    );
    for (const el of els) {
      observer.observe(el);
    }
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join("|")]);
  return active;
}

/** The contents list's link: the active one gets the green rule and full-strength text, like in a post. */
export const outlineLink = (on: boolean) => `-ml-px px-3 py-[5px] ${on ? "border-l-signal text-foreground border-l-2" : "text-dim hover:text-foreground"}`;
