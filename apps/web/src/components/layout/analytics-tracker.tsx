import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { actionsFromSearch, startTracking, trackAction, whereOf } from "@/lib/analytics";

/** Reports each public page the visitor opens (ADR 0040). Renders nothing; browser only. */
export function AnalyticsTracker() {
  const router = useRouter();
  useEffect(() => {
    const tracking = startTracking();
    const enter = () => {
      const leaf = router.state.matches.at(-1);
      tracking.enter(
        whereOf(
          leaf && { routeId: leaf.routeId, params: leaf.params as Record<string, string>, status: leaf.status },
          router.state.location.pathname,
        ),
      );
    };
    enter();
    // Only a change of page counts: a filter or a panel in the address (search params) is the same page.
    const unsubscribe = router.subscribe("onResolved", (event) => {
      if (event.pathChanged) {enter();}
      else if (event.hrefChanged) {
        for (const name of actionsFromSearch(event.fromLocation?.search ?? {}, event.toLocation.search)) {trackAction(name);}
      }
    });
    return () => {
      unsubscribe();
      tracking.stop();
    };
  }, [router]);
  return null;
}
