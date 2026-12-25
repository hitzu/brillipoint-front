import { useCallback, useEffect, useState } from "react";

import { getQuotePromotions } from "../../api/services/quoterService";
import type { QuoterPromotion } from "./types";

export const useQuotePromotions = () => {
  const [promotions, setPromotions] = useState<QuoterPromotion[]>([]);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    setFailed(false);
    try {
      setPromotions(await getQuotePromotions());
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { promotions, failed, reload };
};
