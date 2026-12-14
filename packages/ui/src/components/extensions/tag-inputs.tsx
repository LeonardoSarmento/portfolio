"use client";

import * as React from "react";

import { PencilSimpleIcon, XIcon } from "@phosphor-icons/react";
import { TooltipComponentProvider } from "../tooltip-provider";
import { Badge } from "../badge";
import { Button } from "../button";
import { Input } from "../input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "../input-group";
import { cn } from "cn";
import { Popover, PopoverContent, PopoverTrigger } from "../popover";
import { parseTagsInputValue } from "./tag-input-utils";

export type TagsInputProps = Omit<
  React.ComponentProps<typeof InputGroupInput>,
  "value" | "defaultValue" | "onChange"
> & {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  validateValue?: (value: string) => boolean;
  separators?: string[];
  maxItems?: number;
  maxVisibleItems?: number;
};

const EMPTY_TAGS: string[] = [];
const DEFAULT_TAG_SEPARATORS: string[] = ["Enter", ",", "Tab"];

type TagEditPopoverProps = {
  disabled?: boolean;
  editingIndex: number | null;
  editingInputRef: React.RefObject<HTMLInputElement | null>;
  editingValue: string;
  index: number;
  onCommit: () => void;
  onEditingValueChange: (value: string) => void;
  onReset: () => void;
  onStartEditing: (index: number) => void;
};

function TagEditPopover({
  disabled,
  editingIndex,
  editingInputRef,
  editingValue,
  index,
  onCommit,
  onEditingValueChange,
  onReset,
  onStartEditing,
}: TagEditPopoverProps) {
  const isOpen = editingIndex === index;

  return (
    <Popover
      open={isOpen}
      onOpenChange={(open) => {
        if (open) {
          onStartEditing(index);
          return;
        }

        onReset();
      }}
    >
      <PopoverTrigger render={
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          disabled={disabled}
          aria-label="Editar tag"
          onClick={(event) => event.stopPropagation()}
          className="text-muted-foreground hover:text-foreground size-4 shrink-0 rounded-sm p-0 hover:bg-transparent"
        >
          <PencilSimpleIcon data-icon="inline-start" />
        </Button>
} />

      <PopoverContent
        align="start"
        className="flex w-72 flex-col gap-3 p-3"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium">Editar tag</p>
          <p className="text-muted-foreground text-xs">
            Atualize o texto e confirme para manter a lista consistente.
          </p>
        </div>

        <Input
          ref={editingInputRef}
          autoFocus
          disabled={disabled}
          value={isOpen ? editingValue : ""}
          onChange={(event) => onEditingValueChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onCommit();
              return;
            }

            if (event.key === "Escape") {
              event.preventDefault();
              onReset();
            }
          }}
          className="h-8"
        />

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onReset}>
            Cancelar
          </Button>
          <Button type="button" size="sm" onClick={onCommit}>
            Salvar
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function TagsInput({
  value,
  defaultValue = EMPTY_TAGS,
  onValueChange,
  validateValue,
  separators = DEFAULT_TAG_SEPARATORS,
  maxItems,
  maxVisibleItems = 8,
  placeholder,
  className,
  disabled,
  ...props
}: TagsInputProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const editingInputRef = React.useRef<HTMLInputElement>(null);
  const [inputValue, setInputValue] = React.useState("");
  const [internalValue, setInternalValue] = React.useState(defaultValue);
  const [editingIndex, setEditingIndex] = React.useState<number | null>(null);
  const [editingValue, setEditingValue] = React.useState("");

  const tags = value ?? internalValue;
  const visibleTags = tags.slice(0, maxVisibleItems);
  const hiddenCount = tags.length - visibleTags.length;

  const setTags = React.useCallback(
    (nextValue: string[]) => {
      setInternalValue(nextValue);
      onValueChange?.(nextValue);
    },
    [onValueChange],
  );

  function addTag(rawValue: string) {
    const nextTags = parseTagsInputValue(rawValue);

    if (!nextTags.length) return;

    const nextSet = new Set(tags);

    for (const tag of nextTags) {
      if (maxItems && nextSet.size >= maxItems) break;
      if (validateValue && !validateValue(tag)) continue;

      nextSet.add(tag);
    }

    setTags(Array.from(nextSet));
    setInputValue("");
  }

  function removeTagAt(index: number) {
    setTags(tags.filter((_, currentIndex) => currentIndex !== index));
  }

  function resetEditingState() {
    setEditingIndex(null);
    setEditingValue("");
  }

  function startEditingTag(index: number) {
    if (disabled) return;

    setEditingIndex(index);
    setEditingValue(tags[index] ?? "");
  }

  function commitEditingTag() {
    if (editingIndex === null) return;

    const nextValue = editingValue.trim();

    if (!nextValue) {
      resetEditingState();
      return;
    }

    if (validateValue && !validateValue(nextValue)) return;

    const nextTags = tags.map((tag, index) => (index === editingIndex ? nextValue : tag));
    const uniqueTags = Array.from(new Set(nextTags));

    setTags(uniqueTags);
    resetEditingState();
  }

  function renderTag(tag: string, index: number) {
    return (
      <TooltipComponentProvider tooltipContent={tag} key={tag}>
        <Badge
          variant="secondary"
          className="group/tag h-7 max-w-full gap-1 rounded-md border border-transparent px-2 pr-1 text-xs sm:max-w-56"
        >
          <span className="truncate">{tag}</span>
          <div className="flex items-center gap-0.5 opacity-70 transition-opacity group-hover/tag:opacity-100">
            <TagEditPopover
              disabled={disabled}
              editingIndex={editingIndex}
              editingInputRef={editingInputRef}
              editingValue={editingValue}
              index={index}
              onCommit={commitEditingTag}
              onEditingValueChange={setEditingValue}
              onReset={resetEditingState}
              onStartEditing={startEditingTag}
            />

            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={disabled}
              aria-label={`Remover ${tag}`}
              onClick={(event) => {
                event.stopPropagation();
                removeTagAt(index);
              }}
              className="text-muted-foreground hover:text-foreground size-4 shrink-0 rounded-sm p-0 hover:bg-transparent"
            >
              <XIcon data-icon="inline-start" />
            </Button>
          </div>
        </Badge>
      </TooltipComponentProvider>
    );
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (separators.includes(event.key)) {
      event.preventDefault();
      addTag(inputValue);
      return;
    }

    if (event.key === "Backspace" && !inputValue && tags.length > 0) {
      removeTagAt(tags.length - 1);
    }
  }

  return (
    <InputGroup
      data-disabled={disabled}
      className={cn(
        "h-auto min-h-9 flex-wrap items-start gap-1.5 p-1.5",
        "max-h-32 overflow-y-auto sm:max-h-40 md:max-h-48",
        className,
      )}
      onClick={() => inputRef.current?.focus()}
    >
      {tags.length > 0 && (
        <InputGroupAddon
          align="inline-start"
          className="flex min-w-0 flex-1 flex-wrap justify-start gap-1 p-0"
        >
          {visibleTags.map((tag, index) => renderTag(tag, index))}

          {hiddenCount > 0 && (
            <Popover>
              <PopoverTrigger render={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled}
                  className="h-7 rounded-full px-2 text-xs"
                  onClick={(event) => event.stopPropagation()}
                >
                  +{hiddenCount}
                </Button>
} />

              <PopoverContent
                align="start"
                className="max-h-64 w-80 overflow-y-auto p-2"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="text-muted-foreground mb-2 px-1 text-xs font-medium">
                  {hiddenCount} item{hiddenCount > 1 ? "s" : ""} escondido
                  {hiddenCount > 1 ? "s" : ""}
                </div>

                <div className="flex flex-wrap gap-1">
                  {tags
                    .slice(maxVisibleItems)
                    .map((tag, index) => renderTag(tag, index + maxVisibleItems))}
                </div>
              </PopoverContent>
            </Popover>
          )}
        </InputGroupAddon>
      )}

      <InputGroupInput
        ref={inputRef}
        disabled={disabled}
        value={inputValue}
        placeholder={tags.length === 0 ? placeholder : undefined}
        onChange={(event) => setInputValue(event.target.value)}
        onKeyDown={handleKeyDown}
        onPaste={(event) => {
          event.preventDefault();
          addTag(event.clipboardData.getData("text"));
        }}
        onBlur={() => addTag(inputValue)}
        className="h-6 min-w-28 flex-1 px-1 py-0 sm:min-w-40"
        {...props}
      />
    </InputGroup>
  );
}
