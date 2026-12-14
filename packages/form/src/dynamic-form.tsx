import type { ComponentType, ReactNode } from "react";

import { CheckboxField } from "./fields/checkbox-field";
import { CodeField } from "./fields/code-field";
import { ColorField } from "./fields/color-field";
import { DateField } from "./fields/date-field";
import { FileField } from "./fields/file-field";
import { LinkField } from "./fields/link-field";
import { NumberField } from "./fields/number-field";
import { PasswordField } from "./fields/password-field";
import { RadioField } from "./fields/radio-field";
import { RatingField } from "./fields/rating-field";
import { SelectField } from "./fields/select-field";
import type { Option } from "./fields/select-field";
import { SliderField } from "./fields/slider-field";
import { SwitchField } from "./fields/switch-field";
import { TextField } from "./fields/text-field";
import { TextareaField } from "./fields/textarea-field";
import type { FrameProps } from "./field-frame";
import type { MaskName } from "./masks";

// One entry per type a configuration can name. The configuration is data (it can come from a
// file or an API); this table is the only place that knows which component draws which type.
export const FIELD_COMPONENTS = {
  text: TextField,
  textarea: TextareaField,
  password: PasswordField,
  number: NumberField,
  select: SelectField,
  checkbox: CheckboxField,
  switch: SwitchField,
  radio: RadioField,
  date: DateField,
  file: FileField,
  rating: RatingField,
  slider: SliderField,
  color: ColorField,
  link: LinkField,
  code: CodeField,
} satisfies Record<string, ComponentType<never>>;

export type FieldType = keyof typeof FIELD_COMPONENTS;

type Base = FrameProps & { name: string };

// One shape per type: a select must have options, a mask only belongs to a text field, and so on.
// What a type does not list is a type error, not an attribute on the page.
export type FieldConfig =
  | (Base & { type: "text"; mask?: MaskName; placeholder?: string; autoComplete?: string })
  | (Base & { type: "textarea"; rows?: number; placeholder?: string })
  | (Base & {
      type: "password";
      placeholder?: string;
      autoComplete?: "current-password" | "new-password";
    })
  | (Base & { type: "number"; min?: number; max?: number; step?: number; placeholder?: string })
  | (Base & { type: "select"; options: ReadonlyArray<Option>; placeholder?: string })
  | (Base & { type: "radio"; options: ReadonlyArray<Option> })
  | (Base & { type: "checkbox" })
  | (Base & { type: "switch" })
  | (Base & { type: "date" })
  | (Base & {
      type: "file";
      accept?: ReadonlyArray<string>;
      multiple?: boolean;
      maxFiles?: number;
      maxSize?: number;
      hint?: string;
    })
  | (Base & { type: "rating"; max?: number })
  | (Base & { type: "slider"; min: number; max: number; step?: number })
  | (Base & { type: "color"; fallback?: string })
  | (Base & { type: "link"; kind?: "url" | "email"; placeholder?: string; autoComplete?: string; maxLength?: number })
  | (Base & { type: "code"; language?: string; rows?: number; placeholder?: string; title?: string });

// Any form made by `useAppForm`: what it needs from the form is `AppField`, whatever the values are.
type AppFieldProps = { name: never; children: () => ReactNode };
type AnyAppForm = { AppField: unknown };

// Draws a form from its configuration. The form itself comes from `useAppForm`, so validation,
// default values and submit stay with the caller.
export function DynamicForm({
  form,
  fields,
  children,
}: {
  form: AnyAppForm;
  fields: ReadonlyArray<FieldConfig>;
  children?: ReactNode;
}) {
  const AppField = form.AppField as ComponentType<AppFieldProps & { key?: string }>;
  return (
    <>
      {fields.map(({ name, type, ...props }) => (
        <AppField key={name} name={name as never}>
          {() => {
            const Component = FIELD_COMPONENTS[type] as ComponentType<
              Omit<FieldConfig, "name" | "type">
            >;
            return <Component {...props} />;
          }}
        </AppField>
      ))}
      {children}
    </>
  );
}
