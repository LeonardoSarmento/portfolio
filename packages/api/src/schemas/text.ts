// Control characters, invisible direction marks and bidirectional overrides can spoof how text displays.
// Multi-line text (the body) may keep tab, LF and CR; one-line fields may not.
export function hasUnsafeChars(value: string, allowWhitespaceControls = false) {
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    const whitespace = code === 0x09 || code === 0x0a || code === 0x0d;
    const control = code < 0x20 || (code >= 0x7f && code <= 0x9f);
    const marks = code === 0x06_1c || code === 0x20_0e || code === 0x20_0f;
    const bidi = (code >= 0x20_2a && code <= 0x20_2e) || (code >= 0x20_66 && code <= 0x20_69);
    if ((control && !(whitespace && allowWhitespaceControls)) || marks || bidi) {
      return true;
    }
  }
  return false;
}

/** Refinement message shared by every text field that uses `hasUnsafeChars`. */
export const noUnsafe = { message: "Caracteres inválidos" } as const;
