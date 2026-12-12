"use client";

import * as PopoverPrimitive from "@ui-sdk/react/popover";
import { cn } from "cn";
import * as React from "react";

// ui-sdk's popover with the project's look: rich content in a floating panel opened from a button.
const Popover = PopoverPrimitive.Popover;

function PopoverTrigger(props: React.ComponentProps<typeof PopoverPrimitive.PopoverTrigger>) {
  return <PopoverPrimitive.PopoverTrigger data-slot="popover-trigger" {...props} />;
}

function PopoverContent({
  className,
  align = "start",
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.PopoverContent>) {
  return (
    <PopoverPrimitive.PopoverContent
      data-slot="popover-content"
      align={align}
      sideOffset={sideOffset}
      className={cn(
        "z-50 w-auto max-w-[calc(100vw-1rem)] origin-(--transform-origin) overflow-hidden rounded-lg border bg-popover p-0 text-popover-foreground shadow-md outline-hidden data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-instant:animate-none",
        className,
      )}
      {...props}
    />
  );
}

export { Popover, PopoverContent, PopoverTrigger };
