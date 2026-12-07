"use client";

import { StarIcon } from "@phosphor-icons/react";
import { Rating as RatingPrimitive, RatingItem as RatingItemPrimitive } from "@ui-sdk/react/rating";
import { cn } from "cn";
import * as React from "react";

// ui-sdk's rating (a radio group of stars) with the project's look. With no children it draws the
// stars itself; a score that ends partway through a star fills that star partway.
function Rating({ className, children, ...props }: React.ComponentProps<typeof RatingPrimitive>) {
  return (
    <RatingPrimitive
      data-slot="rating"
      className={cn("inline-flex items-center gap-0.5", className)}
      {...props}
    >
      {children ?? <RatingItem />}
    </RatingPrimitive>
  );
}

function RatingItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof RatingItemPrimitive>) {
  return (
    <RatingItemPrimitive
      data-slot="rating-item"
      className={cn(
        "relative inline-flex size-5 items-center justify-center rounded-sm text-muted-foreground/50 outline-none transition-colors data-[filled]:text-amber-400 data-[partial]:text-amber-400 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/30",
        className,
      )}
      {...props}
    >
      {children ??
        ((state) => (
          <StarIcon
            aria-hidden="true"
            weight={state.fill >= 0.5 ? "fill" : "regular"}
            className="size-4"
          />
        ))}
    </RatingItemPrimitive>
  );
}

export { Rating, RatingItem };
