import { useCallback, useEffect, useRef, useState } from "react";
import { AxiosError } from "axios";
import { getContractById } from "../../../api/services/contractService";
import type { GetContractByIdResponse } from "../../../interfaces";

type LoadFailure = "not-found" | "failed";

export const useContractDetail = (contractId: number) => {
  const [detail, setDetail] = useState<GetContractByIdResponse | null>(null);
  const [failure, setFailure] = useState<LoadFailure | null>(null);
  const latest = useRef(0);

  /** Keeps the data on screen when it fails, and never rejects. */
  const reload = useCallback(async () => {
    const request = ++latest.current;
    try {
      const loaded = await getContractById(contractId);
      if (request !== latest.current) return;
      setDetail(loaded);
      setFailure(null);
    } catch (error) {
      if (request !== latest.current) return;
      const missing =
        error instanceof AxiosError && error.response?.status === 404;
      setFailure(missing ? "not-found" : "failed");
    }
  }, [contractId]);

  useEffect(() => {
    void reload();
    return () => {
      latest.current++;
    };
  }, [reload]);

  return { detail, failure, reload };
};
