import { useEffect, useState } from "react";

import { calculateQuote } from "../../api/services/quoterService";
import type { CalculatePayload, QuoteResult } from "./types";

const DEBOUNCE_MS = 250;

export const useQuoteCalculation = (payload: CalculatePayload | null) => {
  const key = payload ? JSON.stringify(payload) : null;
  const [done, setDone] = useState<{ key: string; result: QuoteResult } | null>(
    null
  );
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const result = await calculateQuote(JSON.parse(key));
        if (!cancelled) setDone({ key, result });
      } catch {
        if (!cancelled) setFailedKey(key);
      }
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key, attempt]);

  const current = key !== null && done?.key === key;
  return {
    /** Amounts that match the sale on screen; null while they are stale. */
    result: current ? done.result : null,
    /** Last calculated amounts, kept visible while the next ones arrive. */
    lastResult: key === null ? null : (done?.result ?? null),
    failed: key !== null && failedKey === key,
    retry: () => {
      setFailedKey(null);
      setAttempt((value) => value + 1);
    },
  };
};
