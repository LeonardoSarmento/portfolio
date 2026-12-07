"use client";

import { CalendarBlankIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import {
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  DatePicker as DatePickerPrimitive,
  DatePickerContent as DatePickerContentPrimitive,
  DatePickerHint as DatePickerHintPrimitive,
  DatePickerInput as DatePickerInputPrimitive,
  DatePickerTrigger as DatePickerTriggerPrimitive,
} from "@ui-sdk/react/date-picker";
import { cn } from "cn";
import * as React from "react";

import { buttonVariants } from "./button";
import { CalendarDay } from "./calendar";
import { controlButtonClass, controlClass } from "../lib/control-styles";

// ui-sdk's date picker with the project's look. Dates are ISO strings ("2026-10-16"), with no time
// and no time zone. The input takes typed dates in the locale's order; the trigger opens a calendar.
function DatePicker({ className, ...props }: React.ComponentProps<typeof DatePickerPrimitive>) {
  return (
    <DatePickerPrimitive
      data-slot="date-picker"
      className={cn("relative flex w-full flex-wrap items-center", className)}
      {...props}
    />
  );
}

function DatePickerInput({
  className,
  ...props
}: React.ComponentProps<typeof DatePickerInputPrimitive>) {
  return (
    <DatePickerInputPrimitive
      data-slot="date-picker-input"
      className={cn(controlClass, "pr-8", className)}
      {...props}
    />
  );
}

function DatePickerTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DatePickerTriggerPrimitive>) {
  return (
    <DatePickerTriggerPrimitive
      data-slot="date-picker-trigger"
      aria-label="Escolher data"
      className={cn(controlButtonClass, "absolute top-0.5 right-1", className)}
      {...props}
    >
      {children ?? <CalendarBlankIcon aria-hidden="true" />}
    </DatePickerTriggerPrimitive>
  );
}

function DatePickerHint({
  className,
  ...props
}: React.ComponentProps<typeof DatePickerHintPrimitive>) {
  return (
    <DatePickerHintPrimitive
      data-slot="date-picker-hint"
      className={cn("mt-1 w-full text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

const stepButton = cn(
  buttonVariants({ variant: "ghost" }),
  "z-10 size-6 p-0 select-none data-disabled:opacity-50",
);

// The popup, with a one-month calendar made of the same parts as the standalone Calendar.
function DatePickerContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DatePickerContentPrimitive>) {
  return (
    <DatePickerContentPrimitive
      data-slot="date-picker-content"
      className={cn(
        "rounded-md border bg-popover p-3 text-popover-foreground shadow-md [--cell-radius:var(--radius-md)] [--cell-size:--spacing(6)]",
        className,
      )}
      {...props}
    >
      {children ?? (
        <div className="relative flex flex-col gap-4">
          <div className="absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1">
            <CalendarPrevious aria-label="Mês anterior" className={stepButton}>
              <CaretLeftIcon aria-hidden="true" className="size-4" />
            </CalendarPrevious>
            <CalendarNext aria-label="Próximo mês" className={stepButton}>
              <CaretRightIcon aria-hidden="true" className="size-4" />
            </CalendarNext>
          </div>
          <CalendarGrid className="w-full border-collapse">
            {() => (
              <>
                <caption className="mb-4">
                  <div className="flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)">
                    <CalendarHeading className="text-sm font-medium select-none" />
                  </div>
                </caption>
                <CalendarWeekdays className="[&>tr]:flex">
                  {(index) => (
                    <CalendarWeekday
                      index={index}
                      className="flex-1 rounded-(--cell-radius) text-[0.8rem] font-normal text-muted-foreground select-none"
                    >
                      {(state) => state.label.slice(0, 2)}
                    </CalendarWeekday>
                  )}
                </CalendarWeekdays>
                <CalendarWeeks className="[&>tr]:mt-2 [&>tr]:flex [&>tr]:w-full [&>tr>td]:flex-1">
                  {(cell) => <CalendarDay value={cell.date} />}
                </CalendarWeeks>
              </>
            )}
          </CalendarGrid>
        </div>
      )}
    </DatePickerContentPrimitive>
  );
}

export { DatePicker, DatePickerContent, DatePickerHint, DatePickerInput, DatePickerTrigger };
