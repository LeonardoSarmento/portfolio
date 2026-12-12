"use client";

import * as React from "react";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import * as CommandPrimitive from "@ui-sdk/react/command";
import { cn } from "cn";

// ui-sdk's command with the project's look: a search field over a filtered list. The names are the ones of
// the usual command menus (`CommandGroup` takes a `heading`).

function Command({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Command>) {
  return (
    <CommandPrimitive.Command
      data-slot="command"
      className={cn("flex h-full w-full flex-col overflow-hidden rounded-md bg-popover text-popover-foreground", className)}
      {...props}
    />
  );
}

function CommandInput({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.CommandInput>) {
  return (
    <div data-slot="command-input-wrapper" className="flex h-8 items-center gap-2 border-b px-2.5">
      <MagnifyingGlassIcon aria-hidden="true" className="size-3.5 shrink-0 opacity-50" />
      <CommandPrimitive.CommandInput
        data-slot="command-input"
        className={cn("flex h-full w-full bg-transparent text-xs outline-hidden placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50", className)}
        {...props}
      />
    </div>
  );
}

function CommandList({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.CommandList>) {
  return <CommandPrimitive.CommandList data-slot="command-list" className={cn("max-h-72 scroll-py-1 overflow-x-hidden overflow-y-auto", className)} {...props} />;
}

function CommandEmpty({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.CommandEmpty>) {
  return <CommandPrimitive.CommandEmpty data-slot="command-empty" className={cn("py-6 text-center text-xs empty:hidden", className)} {...props} />;
}

function CommandGroup({ className, heading, children, ...props }: Omit<React.ComponentProps<typeof CommandPrimitive.CommandGroup>, "children"> & { heading?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <CommandPrimitive.CommandGroup data-slot="command-group" className={cn("overflow-hidden p-1 text-foreground", className)} {...props}>
      {heading ? <CommandPrimitive.CommandGroupLabel className="px-2 py-1.5 text-xs font-medium text-muted-foreground">{heading}</CommandPrimitive.CommandGroupLabel> : null}
      {children}
    </CommandPrimitive.CommandGroup>
  );
}

function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.CommandItem>) {
  return (
    <CommandPrimitive.CommandItem
      data-slot="command-item"
      className={cn(
        "relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-xs outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-muted data-highlighted:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
        className,
      )}
      {...props}
    />
  );
}

function CommandSeparator({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.CommandSeparator>) {
  return <CommandPrimitive.CommandSeparator data-slot="command-separator" className={cn("-mx-1 h-px bg-border", className)} {...props} />;
}

export { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator };
