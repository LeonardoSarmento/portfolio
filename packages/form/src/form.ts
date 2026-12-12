import { createFormHook } from "@tanstack/react-form";

import { fieldContext, formContext } from "./context";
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
import { SliderField } from "./fields/slider-field";
import { SwitchField } from "./fields/switch-field";
import { TextareaField } from "./fields/textarea-field";
import { TextField } from "./fields/text-field";
import { SubmitButton } from "./submit-button";

export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    TextField,
    TextareaField,
    PasswordField,
    NumberField,
    SelectField,
    CheckboxField,
    SwitchField,
    RadioField,
    DateField,
    FileField,
    RatingField,
    SliderField,
    ColorField,
    LinkField,
    CodeField,
  },
  formComponents: { SubmitButton },
});
