import { Field, FieldDescription, FieldError, FieldLabel } from "@portfolio/ui/components/field";
import { cn } from "cn";
import type { ReactNode } from "react";

import { useFieldContext } from "./context";

export interface FrameProps {
  label?: ReactNode;
  description?: ReactNode;
  /** Keeps the label for screen readers and agents, but not on the screen. */
  hideLabel?: boolean;
  hideError?: boolean;
  required?: boolean;
  /** An error that does not come from validating the field (the server refused the value). Shown with the field's own. */
  error?: string;
  className?: string;
}

// Decorates one control with its label, description and errors. The control gets `id` and
// `aria-invalid` from here so every field is wired the same way. The field's name is its id.
export function FieldFrame({
  label,
  description,
  hideLabel,
  hideError,
  required,
  error: external,
  className,
  children,
}: FrameProps & {
  children: (control: {
    id: string;
    name: string;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
  }) => ReactNode;
}) {
  const field = useFieldContext<unknown>();
  const errors = [...(field.state.meta.errors as Array<{ message?: string } | undefined>), ...(external ? [{ message: external }] : [])];
  const invalid = errors.length > 0;
  const descriptionId = description ? `${field.name}-description` : undefined;
  const errorId = invalid && !hideError ? `${field.name}-error` : undefined;
  const describedBy = [descriptionId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <Field className={className} data-invalid={invalid || undefined}>
      {label ? (
        <FieldLabel htmlFor={field.name} className={cn(hideLabel && "sr-only")}>
          {label}
          {required ? <span aria-hidden="true"> *</span> : null}
        </FieldLabel>
      ) : null}
      {children({
        id: field.name,
        name: field.name,
        "aria-invalid": invalid,
        "aria-describedby": describedBy,
      })}
      {description ? <FieldDescription id={descriptionId}>{description}</FieldDescription> : null}
      {hideError ? null : <FieldError id={errorId} errors={errors} />}
    </Field>
  );
}
