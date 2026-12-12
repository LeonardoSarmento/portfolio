import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@portfolio/ui/components/password-input";

import { useFieldContext } from "../context";
import { FieldFrame } from "../field-frame";
import type { FrameProps } from "../field-frame";

type PasswordFieldProps = FrameProps & {
  autoComplete?: "current-password" | "new-password";
  placeholder?: string;
};

export function PasswordField({
  label,
  description,
  hideLabel,
  hideError,
  required,
  error,
  className,
  ...control
}: PasswordFieldProps) {
  const field = useFieldContext<string>();
  return (
    <FieldFrame {...{ label, description, hideLabel, hideError, required, className, error }}>
      {(aria) => (
        <PasswordInput
          value={field.state.value ?? ""}
          onValueChange={(value) => field.handleChange(value)}
        >
          <PasswordInputControl {...aria} {...control} onBlur={field.handleBlur} />
          <PasswordInputToggle aria-controls={field.name} />
        </PasswordInput>
      )}
    </FieldFrame>
  );
}
