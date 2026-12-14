import { Rating } from "@portfolio/ui/components/rating";

import { useFieldContext } from "../context";
import { FieldFrame } from "../field-frame";
import type { FrameProps } from "../field-frame";

type RatingFieldProps = FrameProps & { max?: number };

export function RatingField({
  label,
  description,
  hideLabel,
  hideError,
  required,
  error,
  className,
  max = 5,
}: RatingFieldProps) {
  const field = useFieldContext<number | null>();
  return (
    <FieldFrame {...{ label, description, hideLabel, hideError, required, className, error }}>
      {({ id, ...aria }) => (
        <Rating
          id={id}
          {...aria}
          aria-label={typeof label === "string" ? label : "Nota"}
          max={max}
          value={field.state.value ?? null}
          onValueChange={(value) => field.handleChange(value)}
        />
      )}
    </FieldFrame>
  );
}
