import { Slider } from "@portfolio/ui/components/slider";

import { useFieldContext } from "../context";
import { FieldFrame } from "../field-frame";
import type { FrameProps } from "../field-frame";

type SliderFieldProps = FrameProps & {
  min: number;
  max: number;
  step?: number;
};

/** A number picked on a track, with its value written beside it. */
export function SliderField({
  label,
  description,
  hideLabel,
  hideError,
  required,
  error,
  className,
  min,
  max,
  step = 1,
}: SliderFieldProps) {
  const field = useFieldContext<number>();
  const value = field.state.value ?? min;
  return (
    <FieldFrame {...{ label, description, hideLabel, hideError, required, className, error }}>
      {() => (
        <div className="flex items-center gap-3">
          <Slider
            value={[value]}
            min={min}
            max={max}
            step={step}
            aria-label={typeof label === "string" ? label : undefined}
            onValueChange={(next) => field.handleChange(Array.isArray(next) ? (next[0] ?? min) : next)}
          />
          <output htmlFor={field.name} className="text-muted-foreground w-8 flex-none text-right text-xs tabular-nums">
            {value}
          </output>
        </div>
      )}
    </FieldFrame>
  );
}
