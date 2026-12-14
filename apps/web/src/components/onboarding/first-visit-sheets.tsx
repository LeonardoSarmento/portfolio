import { useEffect, useState } from "react";

import { useT } from "@/i18n/react";
import { BotAvatar } from "@/components/ui/bot-avatar";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PathIcon } from "@/components/ui/path-icon";
import { canShowInstallSteps, markSeen, useIsPhone, useSeen } from "@/lib/first-visit";
import { whenUsed } from "@/lib/settled";

const primary = "bg-cta flex h-12 flex-1 items-center justify-center rounded-[10px] font-semibold text-white active:scale-[0.97]";
const ghost = "border-line-3 text-foreground flex h-12 items-center justify-center rounded-[10px] border active:scale-[0.97]";
const chip = "bg-line text-signal-soft flex size-11 flex-none items-center justify-center rounded-xl";

const TIPS = [
  { d: "M15 6l-6 6 6 6", title: "onboarding.swipeTitle", hint: "onboarding.swipeHint" },
  { d: "M12 5v14M6 13l6 6 6-6", title: "onboarding.pullTitle", hint: "onboarding.pullHint" },
  { d: "M4 6h16M4 12h10M4 18h13", title: "onboarding.tocTitle", hint: "onboarding.tocHint" },
] as const;

/**
 * Boards 48 and 49: the two first-visit sheets of the phone list. The gesture tips come first; the
 * "install" steps follow on iPhone/iPad Safari, once. Each shows once per device, over the list (never over a post that was just opened).
 */
export function FirstVisitSheets({ listShowing = true }: { listShowing?: boolean }) {
  const t = useT();
  const phone = useIsPhone();
  const tipsSeen = useSeen("tips");
  const installSeen = useSeen("install");
  // Reading navigator needs the browser, so the install check waits for mount.
  const [canInstall, setCanInstall] = useState(false);
  useEffect(() => setCanInstall(canShowInstallSteps()), []);
  // The sheets are for someone who is using the list: they open a moment after the first touch, never over a page that has
  // only just been drawn (and a person who taps a post at once has left before they would have opened).
  const [engaged, setEngaged] = useState(false);
  useEffect(() => {
    let timer: number | undefined;
    let cancelled = false;
    void whenUsed().then(() => {
      if (!cancelled) {
        timer = window.setTimeout(() => setEngaged(true), 1200);
      }
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <BottomSheet open={phone && engaged && listShowing && !tipsSeen} onClose={() => markSeen("tips")} label={t("onboarding.tips")}>
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3.5">
            <BotAvatar size={56} state="idle" mood="happy" />
            <div>
              <h2 className="font-display m-0 text-xl font-extrabold">{t("onboarding.threeTips")}</h2>
              <p className="text-dim m-0 mt-0.5 text-[13px]">{t("onboarding.eachPostIsEmail")}</p>
            </div>
          </div>
          {TIPS.map((tip) => (
            <div key={tip.title} className="flex items-center gap-3.5">
              <span className={chip}><PathIcon d={tip.d} size={22} strokeWidth={2} /></span>
              <div>
                <div className="font-semibold">{t(tip.title)}</div>
                <div className="text-dim text-[13px]">{t(tip.hint)}</div>
              </div>
            </div>
          ))}
          <div className="flex gap-2.5">
            <button type="button" onClick={() => markSeen("tips")} className={`${ghost} w-[104px]`}>{t("onboarding.skip")}</button>
            <button type="button" onClick={() => markSeen("tips")} className={primary}>{t("onboarding.understood")}</button>
          </div>
        </div>
      </BottomSheet>

      <BottomSheet open={phone && engaged && listShowing && tipsSeen && !installSeen && canInstall} onClose={() => markSeen("install")} label={t("onboarding.install")}>
        <div className="flex flex-col gap-4">
          <h2 className="font-display m-0 text-lg font-extrabold">{t("onboarding.install")}</h2>
          <div className="flex items-center gap-3.5">
            <span className="bg-side border-line flex size-16 flex-none items-center justify-center rounded-2xl border"><BotAvatar size={44} state="idle" mood="happy" /></span>
            <p className="text-dim m-0 leading-relaxed">{t("onboarding.installText")}</p>
          </div>
          <ol className="m-0 flex list-none flex-col gap-3 p-0">
            <li className="flex items-center gap-3">
              <span className="bg-line flex size-7 flex-none items-center justify-center rounded-full text-[13px] font-semibold">1</span>
              <span className="flex-1">{t("onboarding.tapShare")}</span>
              <PathIcon d="M12 3v12M8 7l4-4 4 4M5 12v8h14v-8" className="text-dim" />
            </li>
            <li className="flex items-center gap-3">
              <span className="bg-line flex size-7 flex-none items-center justify-center rounded-full text-[13px] font-semibold">2</span>
              <span className="flex-1">{t("onboarding.chooseAdd")}</span>
              <PathIcon d="M12 5v14M5 12h14" className="text-dim" />
            </li>
          </ol>
          <div className="flex gap-2.5">
            <button type="button" onClick={() => markSeen("install")} className={`${ghost} w-32`}>{t("onboarding.notNow")}</button>
            <button type="button" onClick={() => markSeen("install")} className={primary}>{t("onboarding.understood")}</button>
          </div>
        </div>
      </BottomSheet>
    </>
  );
}
