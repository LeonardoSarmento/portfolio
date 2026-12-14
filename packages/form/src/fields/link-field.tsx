import { HyperlinkInput } from "@portfolio/ui/components/extensions/hyperlink";

import { useFieldContext } from "../context";
import { FieldFrame } from "../field-frame";
import type { FrameProps } from "../field-frame";

type LinkFieldProps = FrameProps & {
  /** `email` asks the keyboard for an address; both kinds get the "Abrir" link once the value is valid. */
  kind?: "url" | "email";
  placeholder?: string;
  autoComplete?: string;
  maxLength?: number;
};

/** The `link` type: an address or e-mail, with a link to open it beside the field. */
export function LinkField({ label, description, hideLabel, hideError, required, error, className, kind = "url", ...control }: LinkFieldProps) {
  const field = useFieldContext<string>();
  return (
    <FieldFrame {...{ label, description, hideLabel, hideError, required, className, error }}>
      {(aria) => (
        <HyperlinkInput
          {...aria}
          {...control}
          type={kind}
          value={field.state.value ?? ""}
          onBlur={field.handleBlur}
          onChange={(event) => field.handleChange(event.target.value)}
        />
      )}
    </FieldFrame>
  );
}
