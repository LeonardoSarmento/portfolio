import {
  DatePicker,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerTrigger,
} from "@portfolio/ui/components/date-picker";

import { useFieldContext } from "../context";
import { FieldFrame } from "../field-frame";
import type { FrameProps } from "../field-frame";

// The value is an ISO date ("2026-10-16"), or null while nothing is chosen: no time, no zone.
export function DateField({
  label,
  description,
  hideLabel,
  hideError,
  required,
  error,
  className,
}: FrameProps) {
  const field = useFieldContext<string | null>();
  return (
    <FieldFrame {...{ label, description, hideLabel, hideError, required, className, error }}>
      {(aria) => (
        <DatePicker
          value={field.state.value ?? null}
          onValueChange={(value) => field.handleChange(typeof value === "string" ? value : null)}
        >
          <DatePickerInput {...aria} onBlur={field.handleBlur} />
          <DatePickerTrigger />
          <DatePickerHint />
          <DatePickerContent />
        </DatePicker>
      )}
    </FieldFrame>
  );
}
