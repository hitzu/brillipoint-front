import { useEffect, useState } from "react";

/** Keeps the filters of a list for the browser tab, so they survive opening a record. */
export const useListFilters = <T extends Record<string, string>>(key: string, initial: T) => {
  const storageKey = `list-filters:${key}`;
  const [filters, setFilters] = useState(initial);

  // Read after mounting: the server renders without storage.
  useEffect(() => {
    try {
      const stored = JSON.parse(sessionStorage.getItem(storageKey) ?? "{}");
      setFilters((current) => ({ ...current, ...stored }));
    } catch {
      // Blocked or unreadable storage: start without filters.
    }
  }, [storageKey]);

  const update = (next: T) => {
    setFilters(next);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Blocked storage: the filters still work on this page.
    }
  };

  return [filters, update] as const;
};
