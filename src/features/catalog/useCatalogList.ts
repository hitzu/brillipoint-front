import { useCallback, useEffect, useState } from "react";

export const useCatalogList = <T>(load: () => Promise<T[]>, loadError: string) => {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      setItems(await load());
    } catch {
      setError(loadError);
    }
  }, [load, loadError]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { items, error, setError, reload };
};
