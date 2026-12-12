import { Field, FieldLabel } from "@portfolio/ui/components/field";
import { RadioGroup, RadioGroupItem } from "@portfolio/ui/components/radio-group";

import { useFieldContext } from "../context";
import { FieldFrame } from "../field-frame";
import type { FrameProps } from "../field-frame";
import type { Option } from "./select-field";

type RadioFieldProps = FrameProps & { options: ReadonlyArray<Option> };

export function RadioField({
  label,
  description,
  hideLabel,
  hideError,
  required,
  error,
  className,
  options,
}: RadioFieldProps) {
  const field = useFieldContext<string>();
  return (
    <FieldFrame {...{ label, description, hideLabel, hideError, required, className, error }}>
      {({ id, ...aria }) => (
        <RadioGroup
          id={id}
          {...aria}
          value={field.state.value ?? ""}
          onValueChange={(value) => field.handleChange(value ?? "")}
          aria-label={typeof label === "string" ? label : undefined}
        >
          {options.map((option) => (
            <Field key={option.value} orientation="horizontal">
              <RadioGroupItem id={`${field.name}-${option.value}`} value={option.value} />
              <FieldLabel htmlFor={`${field.name}-${option.value}`}>{option.label}</FieldLabel>
            </Field>
          ))}
        </RadioGroup>
      )}
    </FieldFrame>
  );
}
