import { CalendarBlankIcon } from "@phosphor-icons/react";
import { Button } from "@portfolio/ui/components/button";
import { Calendar } from "@portfolio/ui/components/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@portfolio/ui/components/popover";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@portfolio/ui/components/select";
import { useIsMobile } from "@portfolio/ui/hooks/use-mobile";
import { useState } from "react";

import { useI18n } from "@/i18n/react";
import type { Locale } from "@/i18n/config";
import type { Translate } from "@/i18n/translate";
import { longDay } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** The usual windows, as days back from today, inclusive: "7 dias" is today and the six before it. */
const PRESETS = [
  { value: "24h", label: "period.last24", back: 1 },
  { value: "7d", label: "period.last7", back: 6 },
  { value: "30d", label: "period.last30", back: 29 },
  { value: "90d", label: "period.last90", back: 89 },
] as const;

type Range = { de: string | undefined; ate: string | undefined };

/** A local calendar day as an ISO day (yyyy-mm-dd): no time, no time zone. */
const isoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** The days a shortcut covers, ending today. */
export function presetRange(back: number, now = new Date()): Range {
  return { de: isoDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - back)), ate: isoDay(now) };
}

const presetOf = (range: Range) => PRESETS.find((p) => { const r = presetRange(p.back); return r.de === range.de && r.ate === range.ate; });

/** A day with its year, in the language of the page ("5 dez 2026", "Dec 5, 2026", "2026年12月5日"). */
const dayWithYear = (iso: string, locale: Locale) => longDay(iso, locale);

const labelOf = ({ de, ate }: Range, t: Translate, locale: Locale) => {
  const preset = presetOf({ de, ate });
  if (preset) {return t(preset.label);}
  if (de && ate) {return `${dayWithYear(de, locale)} – ${dayWithYear(ate, locale)}`;}
  if (de) {return t("period.from", dayWithYear(de, locale));}
  if (ate) {return t("period.until", dayWithYear(ate, locale));}
  return t("period.anyDate");
};

function Draft({ applied, onApply, onClear }: { applied: Range; onApply: (range: Range) => void; onClear: () => void }) {
  const { t, locale } = useI18n();
  const mobile = useIsMobile();
  const [draft, setDraft] = useState<Range>(applied);
  const complete = draft.de !== undefined && draft.ate !== undefined && draft.de <= draft.ate;
  const changed = draft.de !== applied.de || draft.ate !== applied.ate;
  const active = applied.de !== undefined || applied.ate !== undefined;
  const preset = presetOf(draft);

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-2 border-b p-3">
        <p className="m-0 text-sm font-medium">{t("period.title")}</p>
        <Select
          value={preset?.value ?? null}
          onValueChange={(next) => {
            const found = PRESETS.find((p) => p.value === next);
            if (found) {onApply(presetRange(found.back));}
          }}
        >
          <SelectTrigger aria-label={t("period.shortcuts")} className="w-full">
            <SelectValue placeholder={t("period.shortcuts")} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {PRESETS.map((p) => (
                <SelectItem key={p.value} value={p.value}>{t(p.label)}</SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <Calendar
        mode="range"
        className="mx-auto p-4 [--cell-size:--spacing(10)] [&_caption]:whitespace-nowrap [&_caption]:text-base [&_td]:text-sm [&_th]:text-xs"
        months={mobile ? 1 : 2}
        value={draft.de && draft.ate ? [draft.de, draft.ate] : null}
        defaultMonth={draft.de?.slice(0, 7)}
        onValueChange={(next) => {
          if (Array.isArray(next) && next[0] && next[1]) {setDraft({ de: next[0], ate: next[1] });}
        }}
        locale={locale}
      />
      <div className="flex flex-col gap-3 border-t p-3">
        <p role="status" className="text-muted-foreground m-0 text-xs">
          {complete ? t("period.inclusive", `${dayWithYear(draft.de!, locale)} – ${dayWithYear(draft.ate!, locale)}`) : t("period.pickDates")}
        </p>
        <div className="flex gap-2">
          {complete && changed ? (
            <Button type="button" onClick={() => onApply(draft)}>{t("period.apply")}</Button>
          ) : null}
          {active ? (
            <Button type="button" variant="outline" onClick={onClear}>{t("period.clear")}</Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/**
 * The period filter: one button with the period in words; it opens shortcuts for the usual windows and
 * a calendar range. Both ends are inclusive. Values are ISO days (yyyy-mm-dd). The URL may still carry
 * only one end (`?de=` or `?ate=`), which the button describes ("A partir de…", "Até…").
 */
export function PeriodFilter({
  de,
  ate,
  onChange,
  compact = false,
  className,
}: {
  de?: string;
  ate?: string;
  onChange: (de: string | undefined, ate: string | undefined) => void;
  /** The desktop list (340 px): a smaller button. The phone sheet keeps a 44 px target. */
  compact?: boolean;
  className?: string;
}) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const invalid = de !== undefined && ate !== undefined && de > ate;
  const applied: Range = { de, ate };

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={<Button type="button" variant="outline" aria-label={`${t("period.label")}: ${labelOf({ de, ate }, t, locale)}`} className={cn("w-full justify-start", compact ? "h-8 text-xs" : "h-11 text-base")} />}
        >
          <CalendarBlankIcon aria-hidden="true" />
          <span className="truncate">{labelOf(applied, t, locale)}</span>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto max-w-[calc(100vw-1.5rem)] p-0">
          {open ? (
            <Draft
              key={`${de}:${ate}`}
              applied={applied}
              onApply={(next) => { onChange(next.de, next.ate); setOpen(false); }}
              onClear={() => { onChange(undefined, undefined); setOpen(false); }}
            />
          ) : null}
        </PopoverContent>
      </Popover>
      {invalid ? (
        <p role="alert" className="text-warn-soft m-0 text-[13px] leading-snug">
          {t("period.invalid")}
        </p>
      ) : null}
    </div>
  );
}
