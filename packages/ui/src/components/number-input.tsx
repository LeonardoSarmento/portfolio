"use client";

import { MinusIcon, PlusIcon } from "@phosphor-icons/react";
import {
  NumberInput as NumberInputPrimitive,
  NumberInputControl as NumberInputControlPrimitive,
  NumberInputDecrement as NumberInputDecrementPrimitive,
  NumberInputGroup as NumberInputGroupPrimitive,
  NumberInputIncrement as NumberInputIncrementPrimitive,
} from "@ui-sdk/react/number-input";
import { cn } from "cn";
import * as React from "react";

import { controlButtonClass } from "../lib/control-styles";

// ui-sdk's number input with the project's look: a bordered group, the field between two step
// buttons. An empty field is `null`, never 0.
function NumberInput(props: React.ComponentProps<typeof NumberInputPrimitive>) {
  return <NumberInputPrimitive data-slot="number-input" {...props} />;
}

function NumberInputGroup({
  className,
  ...props
}: React.ComponentProps<typeof NumberInputGroupPrimitive>) {
  return (
    <NumberInputGroupPrimitive
      data-slot="number-input-group"
      className={cn(
        "flex h-7 w-full min-w-0 items-center gap-0.5 rounded-md border border-input bg-input/20 px-0.5 transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30 has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-2 has-[[aria-invalid=true]]:ring-destructive/20 dark:bg-input/30",
        className,
      )}
      {...props}
    />
  );
}

function NumberInputControl({
  className,
  ...props
}: React.ComponentProps<typeof NumberInputControlPrimitive>) {
  return (
    <NumberInputControlPrimitive
      data-slot="number-input-control"
      className={cn(
        "h-full min-w-0 flex-1 bg-transparent px-1.5 text-center text-sm tabular-nums outline-none placeholder:text-muted-foreground md:text-xs/relaxed",
        className,
      )}
      {...props}
    />
  );
}

function NumberInputDecrement({
  className,
  children,
  ...props
}: React.ComponentProps<typeof NumberInputDecrementPrimitive>) {
  return (
    <NumberInputDecrementPrimitive
      data-slot="number-input-decrement"
      aria-label="Diminuir"
      className={cn(controlButtonClass, className)}
      {...props}
    >
      {children ?? <MinusIcon aria-hidden="true" />}
    </NumberInputDecrementPrimitive>
  );
}

function NumberInputIncrement({
  className,
  children,
  ...props
}: React.ComponentProps<typeof NumberInputIncrementPrimitive>) {
  return (
    <NumberInputIncrementPrimitive
      data-slot="number-input-increment"
      aria-label="Aumentar"
      className={cn(controlButtonClass, className)}
      {...props}
    >
      {children ?? <PlusIcon aria-hidden="true" />}
    </NumberInputIncrementPrimitive>
  );
}

export {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
};
