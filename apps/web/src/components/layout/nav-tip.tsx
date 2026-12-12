import { Tooltip, TooltipContent, TooltipTrigger } from "@portfolio/ui/components/tooltip";

/**
 * Names a control of the collapsed sidebar, the shadcn way (the pattern of its own SidebarMenuButton):
 * the control is the trigger and the content is drawn in a portal, to its right, so the rail's
 * overflow never clips it. Hover or keyboard focus opens it, 300 ms after the pointer rests; once one
 * is open the next opens at once (the primitive groups them). With `show` false it is just the control.
 */
export function NavTip({ label, hint, show = true, children }: { label: string; hint?: string; show?: boolean; children: React.ReactElement }) {
  if (!show) {
    return children;
  }
  return (
    <Tooltip delay={300}>
      <TooltipTrigger render={children} />
      <TooltipContent side="right" sideOffset={18}>
        {label}
        {hint ? <span className="text-background/60">{hint}</span> : null}
      </TooltipContent>
    </Tooltip>
  );
}
