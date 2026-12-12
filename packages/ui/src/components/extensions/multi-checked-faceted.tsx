import * as React from "react";
import { ListDashesIcon as ListXIcon, PlusCircleIcon } from "@phosphor-icons/react";

import { cn } from "cn";
import { Badge } from "../badge";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "../command";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import { Separator } from "../separator";
import { TooltipComponentProvider } from "../tooltip-provider";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "../empty";

export type MultiCheckedOption = {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  count?: number;
};

type MultiCheckedFacetedProps = {
  title: string;
  options: MultiCheckedOption[];
  value?: string[];
  onChange: (value: string[]) => void;
  classNameBadge?: string;
  classNameButton?: string;
  classNamePopover?: string;
  maxSelected?: number;
};

export function MultiCheckedFaceted({
  title,
  options,
  value,
  onChange,
  classNameBadge,
  classNameButton,
  classNamePopover,
  maxSelected,
}: MultiCheckedFacetedProps) {
  const checkedValues = React.useMemo(() => new Set(value ?? []), [value]);
  const popoverContentId = React.useId();
  const [isOpen, setIsOpen] = React.useState(false);
  const [showOnlySelected, setShowOnlySelected] = React.useState(false);
  const canShowOnlySelected = checkedValues.size > 0;
  const shouldShowOnlySelected = showOnlySelected && canShowOnlySelected;
  const reachedLimit = maxSelected ? checkedValues.size >= maxSelected : false;

  // Reset during render instead of in an effect, so clearing the selection costs no extra commit.
  if (!canShowOnlySelected && showOnlySelected) {
    setShowOnlySelected(false);
  }

  const handleSelect = (val: string) => {
    const next = new Set(checkedValues);
    if (next.has(val)) {
      next.delete(val);
    } else {
      if (maxSelected && next.size >= maxSelected) return;
      next.add(val);
    }
    onChange(Array.from(next));
  };
  const handleClear = () => {
    onChange([]);
  };
  const selectedOptions = React.useMemo(
    () => options.filter((opt) => checkedValues.has(opt.id)),
    [options, checkedValues],
  );
  const filteredOptions = React.useMemo(() => {
    if (!shouldShowOnlySelected) return options;
    const selected = options.filter((opt) => checkedValues.has(opt.id));
    return selected.length > 0 ? selected : options;
  }, [options, checkedValues, shouldShowOnlySelected]);
  const visibleBadges = selectedOptions.slice(0, 2);
  const hiddenCount = selectedOptions.length - visibleBadges.length;
  const hasOptions = options.length > 0;
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <div data-slot="multi-checked-faceted" className="flex min-w-0 max-w-full items-center">
        <PopoverTrigger render={
          <Button
            data-slot="multi-checked-faceted-trigger"
            type="button"
            variant="outline"
            size="default"
            aria-controls={popoverContentId}
            aria-expanded={isOpen}
            className={cn("min-w-0 max-w-full overflow-hidden border-dashed", classNameButton)}
          >
            <PlusCircleIcon aria-hidden="true" data-icon="inline-start" />
            <span className="shrink-0">{title}</span>
            {checkedValues.size > 0 && (
              <>
                <Separator orientation="vertical" className="h-4 shrink-0" />
                <Badge
                  variant="secondary"
                  className="shrink-0 rounded-sm px-1 font-normal xl:hidden"
                >
                  {checkedValues.size}
                  <span className="sr-only"> selecionados</span>
                </Badge>
                <div className="hidden min-w-0 items-center gap-1 overflow-hidden xl:flex">
                  {visibleBadges.map((opt) => (
                    <Badge
                      key={opt.id}
                      variant="secondary"
                      className={cn(
                        "flex max-w-60 items-center rounded-sm px-1 font-normal",
                        classNameBadge,
                      )}
                    >
                      <TooltipComponentProvider tooltipContent={opt.label}>
                        <span className="truncate">{opt.label}</span>
                      </TooltipComponentProvider>
                    </Badge>
                  ))}
                  {hiddenCount > 0 && (
                    <Badge variant="secondary" className="shrink-0 rounded-sm px-1 font-normal">
                      +{hiddenCount}
                    </Badge>
                  )}
                </div>
              </>
            )}
          </Button>
} />
      </div>
      <PopoverContent
        id={popoverContentId}
        align="start"
        className={cn("w-64 max-w-[calc(100vw-2rem)] p-0", classNamePopover)}
      >
        <Command>
          <CommandInput
            aria-label={`Buscar em ${title}`}
            placeholder={`Buscar em ${title}…`}
            disabled={!hasOptions}
          />

          {hasOptions && (
            <>
              <CommandGroup>
                <CommandItem
                  onSelect={() => {
                    if (!canShowOnlySelected) return;
                    setShowOnlySelected((prev) => !prev);
                  }}
                  className={cn(
                    "cursor-pointer justify-between",
                    !canShowOnlySelected && "cursor-not-allowed opacity-50",
                  )}
                  aria-disabled={!canShowOnlySelected}
                  data-checked={shouldShowOnlySelected}
                >
                  <span className="text-xs text-nowrap">Visualizar somente selecionados</span>
                </CommandItem>
              </CommandGroup>

              <CommandSeparator />
            </>
          )}

          <CommandList>
            {!hasOptions ? (
              <Empty className="min-h-40 rounded-none border-0 px-4 py-6">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <ListXIcon />
                  </EmptyMedia>

                  <EmptyTitle>Nenhuma opção disponível</EmptyTitle>

                  <EmptyDescription>
                    Não existem opções disponíveis para seleção no momento.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <>
                <CommandEmpty>
                  <Empty className="min-h-40 rounded-none border-0 px-4 py-6">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <ListXIcon />
                      </EmptyMedia>

                      <EmptyTitle>Nenhuma opção encontrada</EmptyTitle>

                      <EmptyDescription>Tente buscar utilizando outro termo.</EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                </CommandEmpty>

                <CommandGroup>
                  {filteredOptions.map((option) => {
                    const isSelected = checkedValues.has(option.id);
                    const isDisabled = !isSelected && reachedLimit;

                    return (
                      <CommandItem
                        key={option.id}
                        onSelect={() => {
                          if (!isDisabled) {
                            handleSelect(option.id);
                          }
                        }}
                        className={cn(
                          "[&>svg:last-child]:hidden",
                          isDisabled && "cursor-not-allowed opacity-50",
                        )}
                      >
                        <Checkbox
                          checked={isSelected}
                          disabled={isDisabled}
                          aria-label={`${isSelected ? "Desmarcar" : "Selecionar"} ${option.label}`}
                          onCheckedChange={() => handleSelect(option.id)}
                          onClick={(event) => event.stopPropagation()}
                        />

                        {option.icon && <option.icon className="text-muted-foreground" />}

                        <TooltipComponentProvider tooltipContent={option.label}>
                          <span className="truncate">{option.label}</span>
                        </TooltipComponentProvider>

                        {option.count !== undefined && (
                          <span className="ml-auto min-w-4 text-right font-mono text-xs tabular-nums">
                            {option.count}
                          </span>
                        )}
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              </>
            )}
          </CommandList>

          {checkedValues.size > 0 && (
            <>
              <CommandSeparator />

              <CommandGroup>
                <CommandItem onSelect={handleClear} className="justify-center text-center">
                  Limpar filtros
                </CommandItem>
              </CommandGroup>
            </>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}
