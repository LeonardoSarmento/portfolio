import * as React from "react";
import { cn } from "cn";

import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

/**
 * Shows `tooltipContent` over its child on hover and focus; with no content it renders the child as it is.
 * The child must be one element that takes a ref (a button, an input group...).
 */
function TooltipComponentProvider({
  tooltipContent,
  classnameTooltip,
  children,
}: {
  tooltipContent?: React.ReactNode;
  classnameTooltip?: string;
  children: React.ReactElement;
}) {
  if (!tooltipContent) {
    return children;
  }
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent className={cn(classnameTooltip)}>{tooltipContent}</TooltipContent>
    </Tooltip>
  );
}

export { TooltipComponentProvider };
