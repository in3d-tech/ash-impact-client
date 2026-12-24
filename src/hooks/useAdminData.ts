import { useCallback, useEffect, useState } from "react";

/**
 * Loads data for an admin tab, and loads it again each time the tab is opened
 * (tabs stay mounted while hidden, so loading once would go stale).
 * `load` must be a stable function, e.g. one from api/admin.ts.
 */
export function useAdminData<T>(load: () => Promise<T>, active: boolean) {
  const [data, setData] = useState<T | null>(null); // null until first loaded
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    load().then(
      (d) => {
        if (cancelled) return;
        setData(d);
        setError(null);
      },
      (e: Error) => {
        if (!cancelled) setError(e.message);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [load, active, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { data, error, retry };
}
