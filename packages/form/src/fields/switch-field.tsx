import { Field, FieldDescription, FieldError, FieldLabel } from "@portfolio/ui/components/field";
import { Switch } from "@portfolio/ui/components/switch";

import { useFieldContext } from "../context";
import type { FrameProps } from "../field-frame";

export function SwitchField({ label, description, hideError, className }: FrameProps) {
  const field = useFieldContext<boolean>();
  const errors = field.state.meta.errors as Array<{ message?: string } | undefined>;
  return (
    <Field
      orientation="horizontal"
      className={className}
      data-invalid={errors.length > 0 || undefined}
    >
      <div className="grid flex-1 gap-1">
        <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
        {description ? (
          <FieldDescription id={`${field.name}-description`}>{description}</FieldDescription>
        ) : null}
        {hideError ? null : <FieldError errors={errors} />}
      </div>
      <Switch
        id={field.name}
        name={field.name}
        aria-invalid={errors.length > 0}
        aria-describedby={description ? `${field.name}-description` : undefined}
        checked={field.state.value ?? false}
        onCheckedChange={(checked) => field.handleChange(checked)}
        onBlur={field.handleBlur}
      />
    </Field>
  );
}
