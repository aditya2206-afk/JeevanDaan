import { useEffect, useState } from "react";
import { getCampWindow } from "@/utils/campStatus";

/**
 * Keeps a live `Date` ticking automatically so dynamic camp statuses and
 * registration eligibility transition in real time without a page reload.
 */
export function useLiveTime(camps = [], intervalMs = 10000) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const tick = () => setNow(new Date());
    const intervalId = window.setInterval(tick, intervalMs);

    // Schedule an exact timeout for the nearest upcoming start/end boundary
    let boundaryTimeoutId = null;
    const currentMs = Date.now();
    let nearestDelta = Infinity;

    for (const camp of camps || []) {
      const { startDateTime, endDateTime } = getCampWindow(camp);
      if (startDateTime) {
        const delta = startDateTime.getTime() - currentMs;
        if (delta > 0 && delta < nearestDelta) nearestDelta = delta;
      }
      if (endDateTime) {
        const delta = endDateTime.getTime() - currentMs;
        if (delta > 0 && delta < nearestDelta) nearestDelta = delta;
      }
    }

    if (Number.isFinite(nearestDelta) && nearestDelta <= 24 * 60 * 60 * 1000) {
      boundaryTimeoutId = window.setTimeout(tick, nearestDelta + 50);
    }

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        tick();
      }
    };

    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      if (boundaryTimeoutId !== null) window.clearTimeout(boundaryTimeoutId);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [camps, intervalMs]);

  return now;
}
