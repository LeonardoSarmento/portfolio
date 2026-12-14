import { Input } from "@portfolio/ui/components/input";

import { useFieldContext } from "../context";
import { FieldFrame } from "../field-frame";
import type { FrameProps } from "../field-frame";

const HEX = /^#[0-9a-fA-F]{6}$/;

type ColorFieldProps = FrameProps & {
  /** The colour the swatch shows while the text is empty or not a colour yet. */
  fallback?: string;
};

/**
 * A colour as `#rrggbb`: a swatch that opens the system picker, and the text, which can be typed or pasted.
 * Text that is not a colour is flagged; an empty text is allowed (the caller reads it as "the default").
 */
export function ColorField({
  label,
  description,
  hideLabel,
  hideError,
  required,
  error,
  className,
  fallback = "#4ade80",
}: ColorFieldProps) {
  const field = useFieldContext<string>();
  const value = field.state.value ?? "";
  const valid = value === "" || HEX.test(value);
  return (
    <FieldFrame {...{ label, description, hideLabel, hideError, required, className, error: error ?? (valid ? undefined : "Use o formato #rrggbb") }}>
      {(aria) => (
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={HEX.test(value) ? value : fallback}
            onChange={(event) => field.handleChange(event.target.value)}
            aria-label={typeof label === "string" ? `Escolher: ${label}` : "Escolher a cor"}
            className="h-7 w-9 flex-none cursor-pointer rounded border-0 bg-transparent p-0"
          />
          <Input
            {...aria}
            value={value}
            maxLength={7}
            placeholder={fallback}
            onBlur={field.handleBlur}
            onChange={(event) => field.handleChange(event.target.value)}
            className="w-28 tabular-nums"
          />
        </div>
      )}
    </FieldFrame>
  );
}
