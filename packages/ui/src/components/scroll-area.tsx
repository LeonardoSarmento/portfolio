"use client";

import * as React from "react";
import {
  ScrollArea as ScrollAreaRoot,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@ui-sdk/react/scroll-area";
import { cn } from "cn";

// ui-sdk's scroll area with the project's look: a scrollable region with a slim bar.
function ScrollArea({ className, children, ...props }: React.ComponentProps<typeof ScrollAreaRoot>) {
  return (
    <ScrollAreaRoot data-slot="scroll-area" className={cn("relative overflow-hidden", className)} {...props}>
      <ScrollAreaViewport className="size-full rounded-[inherit] outline-none">
        <ScrollAreaContent>{children}</ScrollAreaContent>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar orientation="vertical" className="flex w-2 touch-none p-px select-none">
        <ScrollAreaThumb className="relative flex-1 rounded-full bg-border" />
      </ScrollAreaScrollbar>
    </ScrollAreaRoot>
  );
}

export { ScrollArea };
