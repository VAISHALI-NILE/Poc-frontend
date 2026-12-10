import { useEffect, useState } from "react";

/** True once `active` has stayed true for `delayMs`. */
export function useElapsed(active, delayMs) {
  const [elapsed, setElapsed] = useState(false);
  useEffect(() => {
    setElapsed(false);
    if (!active) return undefined;
    const timer = setTimeout(() => setElapsed(true), delayMs);
    return () => clearTimeout(timer);
  }, [active, delayMs]);
  return elapsed;
}
