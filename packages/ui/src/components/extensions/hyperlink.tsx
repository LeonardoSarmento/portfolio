import * as React from "react";

import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "../input-group";

// Ported from portal-tias (extensions/hyperlink). A text input for an address: when what is typed is a
// link (http or https) or an e-mail, a link beside it opens it in a new tab (or the mail program).

export type HyperlinkInputProps = React.ComponentProps<typeof InputGroupInput> & {
  /** A short text at the end of the field, before the link. */
  hint?: string;
};

const LINK = /^(https?):\/\/(?=.*\.[a-z]{2,})[^\s$.?#].[^\s]*$/i;
const EMAIL = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z]{2,})+$/;

/** The address a value points to: the link itself, `mailto:` for an e-mail, or null when it is neither. */
export function hyperlinkHref(value: string): string | null {
  const text = value.trim();
  if (LINK.test(text)) {return text;}
  if (EMAIL.test(text)) {return `mailto:${text}`;}
  return null;
}

function HyperlinkInput({ className, defaultValue, disabled, hint, onChange, type, value, ref, ...props }: HyperlinkInputProps & { ref?: React.Ref<HTMLInputElement> }) {
  const [internal, setInternal] = React.useState(() => String(defaultValue ?? ""));
  const current = value === undefined ? internal : String(value);
  const href = hyperlinkHref(current);

  return (
    <InputGroup className={typeof className === "string" ? className : undefined} data-disabled={disabled || undefined}>
      <InputGroupInput
        {...props}
        ref={ref}
        type={type ?? "url"}
        disabled={disabled}
        value={current}
        onChange={(event) => {
          setInternal(event.currentTarget.value);
          onChange?.(event);
        }}
      />
      {hint || href ? (
        <InputGroupAddon align="inline-end">
          {hint ? <InputGroupText>{hint}</InputGroupText> : null}
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary cursor-pointer hover:underline"
              onClick={(event) => event.stopPropagation()}
            >
              Abrir
            </a>
          ) : null}
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  );
}

HyperlinkInput.displayName = "HyperlinkInput";

export { HyperlinkInput };
