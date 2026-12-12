import React, { useId, useState } from "react";
import { CaretRightIcon, CaretUpDownIcon } from "@phosphor-icons/react";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../command";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import { cn } from "cn";

export type HierarchicalOption = {
  id: string;
  label: string;
  disabled?: boolean;
  children?: HierarchicalOption[];
};

export type HierarchicalCheckboxProps = {
  options: HierarchicalOption[];
  value?: string[];
  onChange?: (values: string[]) => void;
  placeholder?: string;
  emptyMessage?: string;
  searchPlaceholder?: string;
  className?: string;
  maxDisplayItems?: number;
  disabled?: boolean;
  maxSelected?: number;
  ref?: React.Ref<HTMLButtonElement>;
};

const EMPTY_HIERARCHICAL_VALUES: string[] = [];

function initializeExpandedState(options: HierarchicalOption[]) {
  const expanded: Record<string, boolean> = {};

  const processOption = (option: HierarchicalOption) => {
    if (option.children) {
      expanded[option.id] = false;
      option.children.forEach(processOption);
    }
  };

  options.forEach(processOption);

  return expanded;
}

export function HierarchicalCheckbox({
  options,
  value = EMPTY_HIERARCHICAL_VALUES,
  onChange,
  placeholder = "Selecione...",
  emptyMessage = "Sem resultados.",
  searchPlaceholder = "Filtrar opÃ§Ãµes...",
  className,
  maxDisplayItems = 5,
  disabled,
  maxSelected,
  ref,
}: HierarchicalCheckboxProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const listId = useId();

  const selectedValues = value;

  const updateSelectedValues = (values: string[]) => {
    if (onChange) onChange(values);
  };

  const [expanded, setExpanded] = useState<Record<string, boolean>>(() =>
    initializeExpandedState(options),
  );

  const toggleExpand = (valueToToggle: string, event: React.MouseEvent) => {
    event.stopPropagation();
    setExpanded((prev) => ({
      ...prev,
      [valueToToggle]: !prev[valueToToggle],
    }));
  };

  const getLeafValues = (option: HierarchicalOption): string[] => {
    if (!option.children || option.children.length === 0) {
      return option.disabled ? [] : [option.id];
    }

    const childValues = option.children.flatMap(getLeafValues);
    return childValues.length > 0 ? childValues : [];
  };

  const isPartiallySelected = (option: HierarchicalOption): boolean => {
    if (!option.children) return false;

    const leafValues = getLeafValues(option);
    return (
      leafValues.some((leafValue) => selectedValues.includes(leafValue)) &&
      !leafValues.every((leafValue) => selectedValues.includes(leafValue))
    );
  };

  const isFullySelected = (option: HierarchicalOption): boolean => {
    const leafValues = getLeafValues(option);
    return (
      leafValues.length > 0 && leafValues.every((leafValue) => selectedValues.includes(leafValue))
    );
  };

  const handleSelect = (option: HierarchicalOption) => {
    if (option.disabled) return;

    const leafValues = getLeafValues(option);
    if (leafValues.length === 0) return;

    if (isFullySelected(option)) {
      const newValues = selectedValues.filter(
        (selectedValue) => !leafValues.includes(selectedValue),
      );
      updateSelectedValues(newValues);
      return;
    }

    const newValues = [...new Set([...selectedValues, ...leafValues])];
    if (!maxSelected || newValues.length <= maxSelected) {
      updateSelectedValues(newValues);
    }
  };

  const getSelectedLabels = (): string[] => {
    const findLabel = (
      valueToFind: string,
      optionsToSearch: HierarchicalOption[],
    ): string | undefined => {
      for (const option of optionsToSearch) {
        if (option.id === valueToFind && (!option.children || option.children.length === 0))
          return option.label;
        if (option.children) {
          const childLabel = findLabel(valueToFind, option.children);
          if (childLabel) return childLabel;
        }
      }

      return undefined;
    };

    return selectedValues.flatMap((selectedValue) => {
      const label = findLabel(selectedValue, options);
      return label ? [label] : [];
    });
  };

  const getButtonText = () => {
    if (selectedValues.length === 0) return placeholder;

    const selectedLabels = getSelectedLabels();
    if (selectedLabels.length <= maxDisplayItems) return selectedLabels.join(", ");
    return `${selectedLabels.slice(0, maxDisplayItems).join(", ")} +${selectedLabels.length - maxDisplayItems}`;
  };

  const renderOption = (option: HierarchicalOption, depth = 0) => {
    const isSelected = isFullySelected(option);
    const isPartial = isPartiallySelected(option);
    const isExpandable = option.children && option.children.length > 0;
    const isItemExpanded = expanded[option.id];

    const reachedMax =
      maxSelected !== undefined && selectedValues.length >= maxSelected && !isSelected;
    const isDisabled = option.disabled || reachedMax;

    return (
      <div key={option.id}>
        <CommandItem
          value={option.id}
          onSelect={() => {
            if (!isExpandable && !isDisabled) handleSelect(option);
          }}
          className={cn("flex items-center gap-2", isDisabled && "cursor-not-allowed opacity-50")}
          style={{ paddingLeft: depth > 0 ? `${depth * 1.5}rem` : undefined }}
        >
          {/* The row does the selecting (a click or Enter on it); the box only shows the state. */}
          <Checkbox
            checked={isPartial ? "indeterminate" : isSelected}
            disabled={isDisabled}
            tabIndex={-1}
            aria-hidden="true"
            className="pointer-events-none"
          />

          {isExpandable && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={isDisabled}
              aria-label={isItemExpanded ? `Recolher ${option.label}` : `Expandir ${option.label}`}
              aria-expanded={isItemExpanded}
              onClick={(event) => {
                event.stopPropagation();
                toggleExpand(option.id, event);
              }}
              className={cn(isDisabled && "pointer-events-none")}
            >
              <CaretRightIcon
                data-icon="inline-start"
                className={cn("transition-transform", isItemExpanded && "rotate-90 transform")}
              />
            </Button>
          )}

          <span>{option.label}</span>
        </CommandItem>

        {isExpandable &&
          isItemExpanded &&
          option.children?.map((child) => renderOption(child, depth + 1))}
      </div>
    );
  };

  const filterOptions = (
    optionsToFilter: HierarchicalOption[],
    query: string,
  ): HierarchicalOption[] => {
    if (!query) return optionsToFilter;

    return optionsToFilter.reduce<HierarchicalOption[]>((filtered, option) => {
      const matchesQuery = option.label.toLowerCase().includes(query.toLowerCase());
      const filteredChildren = option.children ? filterOptions(option.children, query) : [];

      if (matchesQuery || filteredChildren.length > 0) {
        filtered.push({
          ...option,
          children: filteredChildren.length > 0 ? filteredChildren : option.children,
        });
      }

      return filtered;
    }, []);
  };

  const filteredOptions = filterOptions(options, searchQuery);

  return (
    <Popover
      open={open}
      onOpenChange={(state) => {
        setOpen(state);
        if (!state) setSearchQuery("");
      }}
    >
      <PopoverTrigger render={
        <Button
          ref={ref}
          variant="outline"
          role="combobox"
          disabled={disabled}
          aria-controls={listId}
          aria-expanded={open}
          className={cn(
            "w-full justify-between",
            !selectedValues.length && "text-muted-foreground",
            className,
            disabled && "cursor-not-allowed opacity-50",
          )}
        >
          <span className="truncate">{getButtonText()}</span>
          <CaretUpDownIcon data-icon="inline-end" className="ml-2 shrink-0 opacity-50" />
        </Button>
} />
      <PopoverContent className="w-full p-0" align="start">
        <Command filter={false} onQueryChange={setSearchQuery}>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList id={listId}>
            <CommandEmpty>{emptyMessage}</CommandEmpty>
            <CommandGroup>{filteredOptions.map((option) => renderOption(option))}</CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
