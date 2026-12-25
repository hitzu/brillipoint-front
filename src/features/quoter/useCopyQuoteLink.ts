import { useState } from "react";

import { copyText } from "../brand-manual/utils/clipboard";
import { publicQuotePath } from "./quoteStatus";

export const publicQuoteUrl = (token: string) =>
  `${window.location.origin}${publicQuotePath(token)}`;

/** Copies the customer link and keeps what to announce about it. */
export const useCopyQuoteLink = () => {
  const [message, setMessage] = useState("");

  const copy = async (token: string) => {
    const url = publicQuoteUrl(token);
    setMessage(
      (await copyText(url))
        ? "Enlace copiado."
        : `No se pudo copiar el enlace: ${url}`
    );
  };

  return { message, copy };
};
