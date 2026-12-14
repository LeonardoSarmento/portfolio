import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@portfolio/ui/components/select";

import { useFieldContext } from "../context";
import { FieldFrame } from "../field-frame";
import type { FrameProps } from "../field-frame";

export interface Option {
  value: string;
  label: string;
}

type SelectFieldProps = FrameProps & { options: ReadonlyArray<Option>; placeholder?: string };

export function SelectField({
  label,
  description,
  hideLabel,
  hideError,
  required,
  error,
  className,
  options,
  placeholder,
}: SelectFieldProps) {
  const field = useFieldContext<string>();
  return (
    <FieldFrame {...{ label, description, hideLabel, hideError, required, className, error }}>
      {(aria) => (
        <Select
          value={field.state.value || null}
          onValueChange={(value) => field.handleChange(value ?? "")}
          placeholder={placeholder}
          items={options.map((option) => ({ ...option }))}
        >
          <SelectTrigger {...aria} className="w-full" onBlur={field.handleBlur}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FieldFrame>
  );
}
