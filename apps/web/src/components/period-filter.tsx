import { DatePicker, DatePickerContent, DatePickerInput, DatePickerTrigger } from "@portfolio/ui/components/date-picker";

import { cn } from "@/lib/utils";

/** A single-date picker's value is an ISO day or null (a range would be an array, which this filter never uses). */
const single = (value: unknown) => (typeof value === "string" ? value : undefined);

/**
 * The period filter: "De" and "Até" are two single-date pickers, not one range picker, so either end can
 * stand alone (only "De", or only "Até"). Both ends are inclusive. Values are ISO days (yyyy-mm-dd).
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
  /** The desktop list (340 px): smaller controls. The phone sheet keeps 44 px targets. */
  compact?: boolean;
  className?: string;
}) {
  const invalid = de !== undefined && ate !== undefined && de > ate;
  // Phone: stacked under 380 px so both fields keep room for the date and the calendar button at 320 px.
  const grid = compact ? "grid-cols-2 gap-2" : "grid-cols-1 gap-2.5 min-[380px]:grid-cols-2";
  const input = compact ? "h-8 pr-8 text-xs" : "h-11 pr-11 text-base";
  const trigger = compact ? "" : "top-0 right-0 size-11";
  const caption = compact ? "text-dim text-[11px]" : "text-soft text-[13px]";

  return (
    <div className={cn("flex flex-col", compact ? "gap-1.5" : "gap-2", className)}>
      <div className={cn("grid", grid)}>
        <div className="flex min-w-0 flex-col gap-1">
          <span className={caption}>De</span>
          <DatePicker value={de ?? null} max={ate} onValueChange={(next) => onChange(single(next), ate)}>
            <DatePickerInput aria-label="De" className={input} />
            <DatePickerTrigger aria-label="Escolher a data inicial" className={trigger} />
            <DatePickerContent />
          </DatePicker>
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <span className={caption}>Até</span>
          <DatePicker value={ate ?? null} min={de} onValueChange={(next) => onChange(de, single(next))}>
            <DatePickerInput aria-label="Até" className={input} />
            <DatePickerTrigger aria-label="Escolher a data final" className={trigger} />
            <DatePickerContent />
          </DatePicker>
        </div>
      </div>
      {invalid ? (
        <p role="alert" className="text-warn-soft m-0 text-[13px] leading-snug">
          A data “De” é depois da “Até”. Ajuste o período; nenhum post aparece enquanto isso.
        </p>
      ) : null}
    </div>
  );
}
