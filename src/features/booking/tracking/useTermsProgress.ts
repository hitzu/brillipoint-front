import { RefObject, useEffect } from "react";

import { reportTermsProgress } from "./reservationTracker";

/** Exposure, not reading: how far down the list the viewport has reached. */
export const useTermsProgress = (
  listRef: RefObject<HTMLElement | null>,
  wordCount: number,
) => {
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    let maxScrollPct = 0;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const pct =
        rect.height > 0
          ? ((window.innerHeight - rect.top) / rect.height) * 100
          : 100;
      maxScrollPct = Math.max(maxScrollPct, Math.min(100, Math.max(0, pct)));
      reportTermsProgress({
        maxScrollPct: Math.round(maxScrollPct),
        reachedEnd: maxScrollPct >= 100,
        wordCount,
      });
    };
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [listRef, wordCount]);
};
