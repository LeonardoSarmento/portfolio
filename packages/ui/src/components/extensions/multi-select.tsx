import { cn } from "cn";

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "../combobox";
import { NoOptions } from "./no-options";

// Several choices from a list, searched by typing, shown as chips. Built on ui-sdk's combobox (the portal's
// version was a compound component on cmdk; this one takes the options as data).

export type MultiSelectOption = { id: string; label: string; disabled?: boolean };

export type MultiSelectProps = {
  options: ReadonlyArray<MultiSelectOption>;
  values: ReadonlyArray<string>;
  onValuesChange: (values: string[]) => void;
  placeholder?: string;
  /** What the list says when the search matches nothing. */
  emptyMessage?: string;
  disabled?: boolean;
  /** No more than this many can be chosen; the rest of the list is switched off. */
  maxSelected?: number;
  className?: string;
  id?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
};

export function MultiSelect({ options, values, onValuesChange, placeholder = "Selecione…", emptyMessage = "Nada encontrado.", disabled, maxSelected, className, ...aria }: MultiSelectProps) {
  const anchor = useComboboxAnchor();
  const label = (id: string) => options.find((option) => option.id === id)?.label ?? id;
  const full = maxSelected !== undefined && values.length >= maxSelected;

  if (options.length === 0) {
    return <NoOptions />;
  }
  return (
    <Combobox
      multiple
      value={[...values]}
      onValueChange={(next) => onValuesChange(next as string[])}
      itemToLabel={label}
      disabled={disabled}
    >
      <ComboboxChips ref={anchor} className={cn("w-full", className)}>
        <ComboboxValue>
          {(selected: Array<string>) =>
            selected.map((id) => (
              <ComboboxChip key={id} value={id} aria-label={label(id)}>
                {label(id)}
              </ComboboxChip>
            ))
          }
        </ComboboxValue>
        <ComboboxChipsInput placeholder={values.length === 0 ? placeholder : undefined} {...aria} />
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
        <ComboboxList>
          {options.map((option) => (
            <ComboboxItem key={option.id} value={option.id} label={option.label} disabled={option.disabled || (full && !values.includes(option.id))}>
              {option.label}
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
