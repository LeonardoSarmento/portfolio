import { useEffect } from "react";

/**
 * Registers /sw.js (offline reading, board 44). Production only: in development a worker would keep
 * answering from an old copy while the code changes under it.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) {return;}
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Without the worker the site works as before, only not offline.
    });
  }, []);
  return null;
}
