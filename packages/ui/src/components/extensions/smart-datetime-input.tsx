"use client";

import React from "react";
import { CalendarIcon } from "@phosphor-icons/react";
import { Button } from "../button";
import { Calendar } from "../calendar";

import { formatDateTime, parseDateTime } from "./smart-datetime-input.utils";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "../input-group";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import { ScrollArea } from "../scroll-area";
import { cn } from "cn";

/* -------------------------------------------------------------------------- */
/*                               Inspired By:                                 */
/*                               @steventey                                   */
/* ------------------https://dub.co/blog/smart-datetime-picker--------------- */
/* -------------------------------------------------------------------------- */

const getValidBaseDate = (disabled?: boolean | ((date: Date) => boolean)): Date => {
  if (!disabled || disabled === true) return new Date();
  let potential = new Date();
  const MAX_DAYS = 365;
  for (let i = 0; i < MAX_DAYS; i++) {
    if (!disabled(potential)) {
      return potential;
    }
    potential = new Date(potential.getTime());
    potential.setDate(potential.getDate() + 1);
  }
  return new Date();
};

// @source: https://www.perplexity.ai/search/in-javascript-how-RfI7fMtITxKr5c.V9Lv5KA#1
// use this pattern to validate the transformed date string for the natural language input
// const naturalInputValidationPattern = '^[A-Z][a-z]{2}sd{1,2},sd{4},sd{1,2}:d{2}s[AP]M$';

// const DEFAULT_SIZE = 96;

/**
 * Smart time input Docs: {@link: https://shadcn-extension.vercel.app/docs/smart-time-input}
 */

/** The calendar speaks `YYYY-MM-DD` (the local day), not Date objects. */
const isoDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const fromIsoDay = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year!, month! - 1, day!);
};

export interface SmartDatetimeInputProps {
  value?: Date;
  onValueChange?: (date: Date) => void;
  /** Dates that cannot be chosen: a date, `{ before }`, `{ after }`, `{ from, to }`, `{ weekday }`, a predicate, or a list of them. */
  disabledDates?: React.ComponentProps<typeof Calendar>["unavailable"];
  disabled?: boolean | ((date: Date) => boolean);
}

interface SmartDatetimeInputContextProps extends SmartDatetimeInputProps {
  Time: string;
  onTimeChange: (time: string) => void;
}

const SmartDatetimeInputContext = React.createContext<SmartDatetimeInputContextProps | null>(null);

const useSmartDateInput = () => {
  const context = React.use(SmartDatetimeInputContext);
  if (!context) {
    throw new Error("useSmartDateInput must be used within SmartDateInputProvider");
  }
  return context;
};

export function SmartDatetimeInput({
  className,
  value,
  onValueChange,
  placeholder,
  disabled,
  disabledDates,
  ref,
  ...inputProps
}: Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "disabled" | "type" | "ref" | "value" | "defaultValue"
> &
  SmartDatetimeInputProps & { ref?: React.Ref<HTMLInputElement> }) {
  // ? refactor to be only used with controlled input
  /*  const [dateTime, setDateTime] = React.useState<Date | undefined>(
    value ?? undefined
  ); */

  const [Time, setTime] = React.useState<string>("");

  const onTimeChange = React.useCallback((time: string) => {
    setTime(time);
  }, []);
  const contextValue = React.useMemo<SmartDatetimeInputContextProps>(
    () => ({ value, onValueChange, Time, onTimeChange, disabled, disabledDates }),
    [value, onValueChange, Time, onTimeChange, disabled, disabledDates],
  );

  return (
    <SmartDatetimeInputContext.Provider value={contextValue}>
      <InputGroup className={className} data-disabled={disabled === true || undefined}>
        <DateTimeLocalInput />
        <NaturalLanguageInput
          {...inputProps}
          placeholder={placeholder}
          disabled={disabled === true}
          ref={ref}
        />
      </InputGroup>
    </SmartDatetimeInputContext.Provider>
  );
}

SmartDatetimeInput.displayName = "DatetimeInput";

/**
 * Checa se um horário específico deve ser desabilitado.
 * @param baseDate - A data selecionada no calendário
 * @param hour - Hora do dia (0-23)
 * @param minute - Minuto do horário
 * @param disabledTime - Função ou boolean para desabilitar horários
 * @returns true se o horário deve ser desabilitado
 */
const isTimeDisabled = (
  baseDate: Date,
  hour: number,
  minute: number,
  disabledTime?: boolean | ((date: Date) => boolean),
) => {
  if (!disabledTime) return false;
  if (disabledTime === true) return true;

  const dateToCheck = new Date(baseDate);
  dateToCheck.setHours(hour, minute, 0, 0);
  return disabledTime(dateToCheck);
};

interface TimeSlot {
  disabled: boolean;
  hour: number;
  index: number;
  label: string;
  part: number;
}

const TimePicker = () => {
  const { value, onValueChange, Time, onTimeChange, disabled } = useSmartDateInput();
  const [activeIndex, setActiveIndex] = React.useState<number>(-1);
  const timestamp = 15;

  const formatSelectedTime = React.useCallback(
    (time: string, hour: number, partStamp: number) => {
      onTimeChange(time);

      const base = value ? new Date(value) : getValidBaseDate(disabled);
      const newVal = parseDateTime(base);
      if (!newVal) return;

      newVal.setHours(hour, partStamp === 0 ? 0 : timestamp * partStamp);
      if (disabled && disabled !== true && disabled(newVal)) return;

      onValueChange?.(newVal);
    },
    [value, onValueChange, onTimeChange, disabled],
  );

  const slots = React.useMemo<TimeSlot[]>(() => {
    const baseDate = value ? new Date(value) : getValidBaseDate(disabled);

    return Array.from({ length: 24 * 4 }, (_, index) => {
      const hour = Math.floor(index / 4);
      const part = index % 4;
      const minute = part * timestamp;

      return {
        disabled: isTimeDisabled(baseDate, hour, minute, disabled),
        hour,
        index,
        label: `${hour}:${part === 0 ? "00" : minute}`,
        part,
      };
    });
  }, [disabled, timestamp, value]);

  const activeSlot = React.useMemo<TimeSlot | null>(() => {
    if (activeIndex < 0 || activeIndex >= slots.length) {
      return null;
    }

    return slots[activeIndex] ?? null;
  }, [activeIndex, slots]);

  const handleKeydown = React.useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      e.stopPropagation();
      const total = slots.length;

      switch (e.key) {
        case "ArrowUp":
          e.preventDefault();
          setActiveIndex((currentIndex) => (currentIndex - 1 + total) % total);
          break;
        case "ArrowDown":
          e.preventDefault();
          setActiveIndex((currentIndex) => (currentIndex + 1) % total);
          break;
        case "Escape":
          setActiveIndex(-1);
          break;
        case "Enter":
          if (!activeSlot || activeSlot.disabled) {
            break;
          }

          formatSelectedTime(activeSlot.label, activeSlot.hour, activeSlot.part);
          break;
      }
    },
    [activeSlot, formatSelectedTime, slots.length],
  );

  const handleClick = React.useCallback(
    (slot: TimeSlot) => {
      formatSelectedTime(slot.label, slot.hour, slot.part);
      setActiveIndex(slot.index);
    },
    [formatSelectedTime],
  );

  const currentTime = React.useMemo(() => {
    if (!Time && value) {
      return { hours: value.getHours(), minutes: value.getMinutes() };
    }

    if (!Time) return { hours: -1, minutes: -1 };

    const [h = -1, m = -1] = Time.split(":").map(Number);
    return { hours: h, minutes: m };
  }, [Time, value]);

  return (
    <div className="relative flex flex-col gap-2 py-3 pr-3">
      <h3 className="text-center text-sm font-medium">Horário</h3>
      <ScrollArea onKeyDown={handleKeydown} className="h-[90%] w-full py-0.5 focus:outline-none">
        <ul className="flex h-full max-h-56 w-28 flex-col items-center gap-1 px-4 py-0.5">
          {slots.map((slot) => {
            const isSelected =
              currentTime.hours === slot.hour &&
              Math.abs(currentTime.minutes - slot.part * timestamp) < timestamp / 2;

            return (
              <li key={`time-${slot.index}`}>
                <Button
                  id={`time-${slot.index}`}
                  type="button"
                  size="sm"
                  variant={isSelected ? "default" : "outline"}
                  disabled={slot.disabled}
                  className={cn("w-full", slot.disabled && "text-muted-foreground opacity-40")}
                  onClick={() => handleClick(slot)}
                >
                  {slot.label}
                </Button>
              </li>
            );
          })}
        </ul>
      </ScrollArea>
    </div>
  );
};

function NaturalLanguageInput({
  placeholder,
  ref,
  onBlur,
  onChange,
  onKeyDown,
  ...props
}: React.ComponentProps<typeof InputGroupInput>) {
  const { value, onValueChange, onTimeChange, disabled: disabledRule } = useSmartDateInput();

  const _placeholder = placeholder ?? 'e.g. "tomorrow at 5pm"';

  const [draftValue, setDraftValue] = React.useState<string | null>(null);
  const inputValue = draftValue ?? (value ? formatDateTime(value) : "");

  const commitParsedDate = React.useCallback(
    (rawValue: string) => {
      const parsedDateTime = parseDateTime(rawValue);

      if (!parsedDateTime) {
        return;
      }

      if (disabledRule && disabledRule !== true && disabledRule(parsedDateTime)) {
        return;
      }

      const PM_AM = parsedDateTime.getHours() >= 12 ? "PM" : "AM";
      const PM_AM_hour = parsedDateTime.getHours();
      const hour =
        PM_AM_hour > 12 ? PM_AM_hour % 12 : PM_AM_hour === 0 || PM_AM_hour === 12 ? 12 : PM_AM_hour;

      onValueChange?.(parsedDateTime);
      setDraftValue(null);
      onTimeChange(`${hour}:${parsedDateTime.getMinutes()} ${PM_AM}`);
    },
    [disabledRule, onTimeChange, onValueChange],
  );

  const handleKeydown = React.useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      switch (event.key) {
        case "Enter":
          commitParsedDate(event.currentTarget.value);
          setDraftValue(null);
          break;
      }

      onKeyDown?.(event);
    },
    [commitParsedDate, onKeyDown],
  );

  const handleBlur = React.useCallback(
    (event: React.FocusEvent<HTMLInputElement>) => {
      commitParsedDate(event.currentTarget.value);
      setDraftValue(null);
      onBlur?.(event);
    },
    [commitParsedDate, onBlur],
  );

  return (
    <InputGroupInput
      {...props}
      ref={ref}
      type="text"
      placeholder={_placeholder}
      value={inputValue}
      onChange={(event) => {
        setDraftValue(event.currentTarget.value);
        onChange?.(event);
      }}
      onKeyDown={handleKeydown}
      onBlur={handleBlur}
    />
  );
}

NaturalLanguageInput.displayName = "NaturalLanguageInput";

const DateTimeLocalInput = () => {
  const { value, onValueChange, Time, onTimeChange, disabled, disabledDates } = useSmartDateInput();

  const handleDateChange = (selectedDate: Date | undefined) => {
    if (!selectedDate) return;

    const newDate = new Date(selectedDate);

    // Mantém o horário atual
    let hours = 0;
    let minutes = 0;
    if (Time) {
      const parts = Time.split(":");
      hours = parseInt(parts[0] ?? "0", 10) || 0;
      minutes = parseInt(parts[1] ?? "0", 10) || 0;
    }
    newDate.setHours(hours, minutes);

    // Verifica se o horário atual está desabilitado na nova data
    const isTimeDisabled = disabled && disabled !== true ? disabled(newDate) : false;

    if (isTimeDisabled) {
      // Só limpa se realmente estiver desabilitado
      onTimeChange("");
      newDate.setHours(0, 0); // opcional
    }

    onValueChange?.(newDate);
  };

  return (
    <InputGroupAddon align="inline-start">
      <Popover modal={false}>
        <PopoverTrigger render={
          <InputGroupButton
            size="icon-xs"
            disabled={disabled === true}
            aria-label="Abrir calendário"
            className={cn(!value && "text-muted-foreground")}
          >
            <CalendarIcon data-icon="inline-start" />
          </InputGroupButton>
} />
        <PopoverContent className="w-auto p-0" sideOffset={8}>
          <div className="flex gap-1">
            <Calendar
              unavailable={disabledDates}
              id={"smart-datetime-calendar"}
              className="peer flex justify-end"
              value={value ? isoDay(value) : undefined}
              onValueChange={(next) => handleDateChange(typeof next === "string" && next ? fromIsoDay(next) : undefined)}
            />
            <TimePicker />
          </div>
        </PopoverContent>
      </Popover>
    </InputGroupAddon>
  );
};

DateTimeLocalInput.displayName = "DateTimeLocalInput";
