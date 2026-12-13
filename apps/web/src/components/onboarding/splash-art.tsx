import { AuthorAvatar } from "@/components/ui/author-avatar";
import { useT } from "@/i18n/react";
import { useProfile } from "@/lib/settings";

/** A small, true picture of the portfolio's front page (the letter inside the envelope). */
export function MiniDesktop() {
  const t = useT();
  const profile = useProfile();
  const row = (label: string, on = false) => (
    <div className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm ${on ? "bg-line text-foreground" : "text-soft"}`}><span className="bg-line-3 size-[18px] rounded" />{label}</div>
  );
  return (
    <div className="sp-screen font-ui flex flex-col bg-background text-sm text-foreground" style={{ width: 1360, height: 800 }}>
      <div className="border-line flex h-10 flex-none items-center justify-center border-b" style={{ background: "#0f0f0f" }}><span className="bg-signal h-[22px] w-[22px] rounded-md" /></div>
      <div className="flex min-h-0 flex-1">
        <div className="bg-side border-line flex w-[272px] flex-none flex-col gap-1 border-r p-3">
          <div className="mb-2 flex items-center gap-2.5"><span className="bg-signal size-8 rounded-lg" /><div><b className="font-display block leading-tight font-extrabold">Leonardo Sarmento</b><span className="text-dim text-xs">{t("brand.tagline")}</span></div></div>
          <div className="border-line text-dim mb-1 flex h-10 items-center rounded-[10px] border px-3.5">{t("nav.search")}</div>
          {row(t("nav.posts"))}{row(t("nav.projects"))}{row(t("nav.about"), true)}{row(t("nav.contact"))}{row(t("nav.archive"))}
        </div>
        <div className="border-line flex w-[340px] flex-none flex-col border-r">
          <div className="border-line border-b px-4 py-3.5"><b className="font-display text-lg font-extrabold">{t("nav.about")}</b></div>
          <div className="bg-selected border-l-signal border-line flex flex-col gap-1 border-b border-l-[3px] px-4 py-3.5"><b className="font-semibold">Leonardo Sarmento</b><span className="font-semibold">{profile.headline}</span><span className="text-dim text-xs">{profile.tagline}</span></div>
          <div className="border-line flex flex-col gap-1 border-b px-4 py-3.5"><b className="font-semibold">Leonardo Sarmento</b><span className="font-semibold">{t("onboarding.resume")}</span></div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="border-line text-dim border-b px-6 py-2.5 text-[13px]">{t("nav.about")} / <span className="text-foreground">{profile.headline}</span></div>
          <div className="flex flex-col gap-6 px-10 py-8">
            <div className="dark text-foreground border-line flex min-h-[240px] flex-col justify-end overflow-hidden rounded-[18px] border bg-[linear-gradient(135deg,#14532d_0%,#0a2e18_45%,#0a0a0a_100%)] p-8">
              <div className="flex items-end gap-6">
                <span className="bg-background border-background rounded-full border-4"><AuthorAvatar size={128} /></span>
                <div>
                  <div className="font-display mb-2 text-[52px] leading-[1.05] font-extrabold tracking-tight">{profile.name}</div>
                  <div className="text-signal-softer text-[13px]"><span className="bg-signal mr-2 inline-block size-2 rounded-full" />{t("contact.availableFor", profile.availableFor ?? "")}</div>
                </div>
              </div>
            </div>
            <p className="font-serif m-0 line-clamp-4 text-[20px] leading-[1.55]">{profile.intro}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MiniPhone() {
  const t = useT();
  const profile = useProfile();
  return (
    <div className="sp-screen font-ui bg-background flex flex-col text-sm text-foreground" style={{ width: 390, height: 844 }}>
      <div className="border-line flex h-14 flex-none items-center gap-3 border-b px-4"><span className="bg-line-3 size-6 rounded" /><b className="font-display font-extrabold">Leonardo Sarmento</b></div>
      <div className="flex flex-col gap-4 px-5 py-6">
        <AuthorAvatar size={96} />
        <div className="font-display text-[32px] leading-[1.1] font-extrabold">{profile.name}</div>
        <div className="text-signal-softer text-[13px]"><span className="bg-signal mr-2 inline-block size-2 rounded-full" />{t("contact.availableFor", profile.availableFor ?? "")}</div>
        <p className="font-serif m-0 line-clamp-6 text-[17px] leading-[1.6]">{profile.intro}</p>
      </div>
    </div>
  );
}

/** The wax seal: a rolled rim, a pressed face and the bot's mark cut into it, lit from the top left. */
export function Wax({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="wx-body" cx=".36" cy=".3" r=".85"><stop offset="0" stopColor="#58c27d" /><stop offset=".5" stopColor="#228448" /><stop offset="1" stopColor="#0d4425" /></radialGradient>
        <radialGradient id="wx-face" cx=".4" cy=".32" r=".8"><stop offset="0" stopColor="#3da363" /><stop offset=".7" stopColor="#1c733d" /><stop offset="1" stopColor="#14562c" /></radialGradient>
      </defs>
      <path d="M50 3c9 0 14 6 22 6s17 6 17 17-6 14-6 22 6 13 4 22-11 14-18 16-12 8-19 8-11-6-20-8-17-8-19-17 4-13 4-21-6-12-3-22S25 11 33 9s8-6 17-6z" fill="url(#wx-body)" />
      <path d="M50 3c9 0 14 6 22 6s17 6 17 17-6 14-6 22 6 13 4 22-11 14-18 16-12 8-19 8-11-6-20-8-17-8-19-17 4-13 4-21-6-12-3-22S25 11 33 9s8-6 17-6z" fill="none" stroke="rgba(255,255,255,.28)" strokeWidth="1.2" />
      <circle cx="50" cy="51" r="33" fill="url(#wx-face)" stroke="#0d4425" strokeWidth="1.6" />
      <circle cx="50" cy="51" r="33" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="1" transform="translate(0 1.4)" />
      {/* the mark, cut in: the lit lower edge is the offset copy */}
      <g transform="translate(0 1.6)" opacity=".55"><rect x="30" y="35" width="40" height="34" rx="11" fill="none" stroke="#7be39d" strokeWidth="3" /><rect x="39" y="45" width="5" height="11" rx="2.5" fill="#7be39d" /><rect x="56" y="45" width="5" height="11" rx="2.5" fill="#7be39d" /></g>
      <rect x="30" y="35" width="40" height="34" rx="11" fill="none" stroke="#0a3a1d" strokeWidth="3" />
      <rect x="39" y="45" width="5" height="11" rx="2.5" fill="#0a3a1d" /><rect x="56" y="45" width="5" height="11" rx="2.5" fill="#0a3a1d" />
    </svg>
  );
}
