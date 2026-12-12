import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@portfolio/ui/components/number-input";

import { useFieldContext } from "../context";
import { FieldFrame } from "../field-frame";
import type { FrameProps } from "../field-frame";

type NumberFieldProps = FrameProps & {
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
};

// An empty field is `undefined` in the form, never 0, so "not answered" and "zero" stay apart.
export function NumberField({
  label,
  description,
  hideLabel,
  hideError,
  required,
  error,
  className,
  min,
  max,
  step,
  placeholder,
}: NumberFieldProps) {
  const field = useFieldContext<number | undefined>();
  return (
    <FieldFrame {...{ label, description, hideLabel, hideError, required, className, error }}>
      {(aria) => (
        <NumberInput
          value={field.state.value ?? null}
          onValueChange={(value) => field.handleChange(value ?? undefined)}
          min={min}
          max={max}
          step={step}
        >
          <NumberInputGroup>
            <NumberInputDecrement />
            <NumberInputControl {...aria} placeholder={placeholder} onBlur={field.handleBlur} />
            <NumberInputIncrement />
          </NumberInputGroup>
        </NumberInput>
      )}
    </FieldFrame>
  );
}
