import { Input } from "@portfolio/ui/components/input";
import type { ComponentProps } from "react";

import { useFieldContext } from "../context";
import { FieldFrame } from "../field-frame";
import type { FrameProps } from "../field-frame";
import { masks } from "../masks";
import type { MaskName } from "../masks";

type TextFieldProps = FrameProps &
  Pick<
    ComponentProps<typeof Input>,
    "type" | "autoComplete" | "placeholder" | "inputMode" | "disabled" | "tabIndex" | "maxLength"
  > & {
    mask?: MaskName;
  };

export function TextField({
  label,
  description,
  hideLabel,
  hideError,
  required,
  error,
  className,
  mask,
  ...control
}: TextFieldProps) {
  const field = useFieldContext<string>();
  return (
    <FieldFrame {...{ label, description, hideLabel, hideError, required, className, error }}>
      {(aria) => (
        <Input
          {...aria}
          {...control}
          value={field.state.value ?? ""}
          onBlur={field.handleBlur}
          onChange={(event) =>
            field.handleChange(mask ? masks[mask](event.target.value) : event.target.value)
          }
        />
      )}
    </FieldFrame>
  );
}
