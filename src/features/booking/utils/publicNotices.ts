import { formatDay } from "../../quoter/quoteStatus";

/** Notices that read the same on the public page and in its PDF. */
export const CANCELLED_CONTRACT_NOTICE =
  "Este contrato está cancelado. Tu fecha ya no está reservada.";

export const QUOTE_TRANSPORT_NOTE =
  "Traslado por confirmar según la ubicación de tu evento";

export const QUOTE_NOTICE_TITLE = "Esta es tu cotización";

export const quoteNoticeText = ({
  validUntil,
  expired,
}: {
  validUntil: string | null;
  expired: boolean;
}) =>
  expired
    ? "Esta cotización ha vencido. Contáctanos para consultar la disponibilidad de tu fecha."
    : `Tu fecha no está apartada hasta que reserves con tu anticipo.${
        validUntil ? ` Vigente hasta el ${formatDay(validUntil)}.` : ""
      }`;
