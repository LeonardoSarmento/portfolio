import * as React from "react";

import { Button } from "../button";
import { TooltipComponentProvider } from "../tooltip-provider";

export type ButtonWithTooltipProps = React.ComponentProps<typeof Button> & {
  tooltipContent?: string;
  classnameTooltip?: string;
};

/** A button that explains itself on hover and focus. */
export function ButtonWithTooltip({ tooltipContent, children, classnameTooltip, ...props }: ButtonWithTooltipProps) {
  return (
    <TooltipComponentProvider tooltipContent={tooltipContent} classnameTooltip={classnameTooltip}>
      <Button {...props}>{children}</Button>
    </TooltipComponentProvider>
  );
}
