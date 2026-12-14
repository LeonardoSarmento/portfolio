import { Textarea } from "@portfolio/ui/components/textarea";
import type { ComponentProps } from "react";

import { useFieldContext } from "../context";
import { FieldFrame } from "../field-frame";
import type { FrameProps } from "../field-frame";

type TextareaFieldProps = FrameProps &
  Pick<ComponentProps<typeof Textarea>, "rows" | "placeholder" | "disabled" | "spellCheck"> & {
    /** Runs on Ctrl+Enter (Cmd+Enter), the way a message is sent from the keyboard. */
    onModEnter?: () => void;
  };

export function TextareaField({
  label,
  description,
  hideLabel,
  hideError,
  required,
  error,
  className,
  onModEnter,
  ...control
}: TextareaFieldProps) {
  const field = useFieldContext<string>();
  return (
    <FieldFrame {...{ label, description, hideLabel, hideError, required, className, error }}>
      {(aria) => (
        <Textarea
          {...aria}
          {...control}
          value={field.state.value ?? ""}
          onBlur={field.handleBlur}
          onChange={(event) => field.handleChange(event.target.value)}
          onKeyDown={(event) => {
            if (onModEnter && event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              onModEnter();
            }
          }}
        />
      )}
    </FieldFrame>
  );
}
