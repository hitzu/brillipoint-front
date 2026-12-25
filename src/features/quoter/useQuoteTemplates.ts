import { useCallback, useEffect, useState } from "react";

import { getQuoteTemplates } from "../../api/services/quoterService";
import type { QuoteTemplate } from "./types";

export const useQuoteTemplates = () => {
  const [templates, setTemplates] = useState<QuoteTemplate[]>([]);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    setFailed(false);
    try {
      setTemplates(await getQuoteTemplates());
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { templates, failed, reload };
};
