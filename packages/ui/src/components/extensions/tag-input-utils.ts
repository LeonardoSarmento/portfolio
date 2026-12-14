const TAG_SEPARATOR_PATTERN = /[,;\n\r\t]+/;

export function parseTagsInputValue(rawValue: string): string[] {
  return rawValue.split(TAG_SEPARATOR_PATTERN).flatMap((item) => {
    const trimmedItem = item.trim();

    return trimmedItem ? [trimmedItem] : [];
  });
}
