import { createFormHook } from "@tanstack/react-form";

import { fieldContext, formContext } from "./context";
import { CheckboxField } from "./fields/checkbox-field";
import { PasswordField } from "./fields/password-field";
import { SelectField } from "./fields/select-field";
import { TextareaField } from "./fields/textarea-field";
import { TextField } from "./fields/text-field";
import { SubmitButton } from "./submit-button";

// The form hook for pages anyone can open: only the controls a public page needs. The date picker,
// file input, rating, number input and radio group are left out, so a visitor never downloads them.
export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField, TextareaField, PasswordField, SelectField, CheckboxField },
  formComponents: { SubmitButton },
});
