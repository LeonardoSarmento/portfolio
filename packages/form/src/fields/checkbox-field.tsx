import { Checkbox } from "@portfolio/ui/components/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@portfolio/ui/components/field";

import { useFieldContext } from "../context";
import type { FrameProps } from "../field-frame";

// The label sits beside the box, so this field frames itself instead of using FieldFrame.
export function CheckboxField({ label, description, hideError, required, className }: FrameProps) {
  const field = useFieldContext<boolean>();
  const errors = field.state.meta.errors as Array<{ message?: string } | undefined>;
  return (
    <Field
      orientation="horizontal"
      className={className}
      data-invalid={errors.length > 0 || undefined}
    >
      <Checkbox
        id={field.name}
        name={field.name}
        checked={field.state.value ?? false}
        aria-invalid={errors.length > 0}
        aria-describedby={description ? `${field.name}-description` : undefined}
        onCheckedChange={(checked) => field.handleChange(checked === true)}
        onBlur={field.handleBlur}
      />
      <div className="grid gap-1">
        <FieldLabel htmlFor={field.name}>
          {label}
          {required ? <span aria-hidden="true"> *</span> : null}
        </FieldLabel>
        {description ? (
          <FieldDescription id={`${field.name}-description`}>{description}</FieldDescription>
        ) : null}
        {hideError ? null : <FieldError errors={errors} />}
      </div>
    </Field>
  );
}
