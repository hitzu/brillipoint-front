import { formatLongSpanishDate } from "@common/dates";
import type { GetContractByIdResponse, Payment } from "../../../interfaces";

export const PRICES_NOTE = "Todos los precios están en pesos mexicanos (MXN).";

export const TRANSPORT_NOTES = {
  included: "Traslado incluido sin costo adicional.",
  pending_quote:
    "Te avisaremos el costo del traslado una vez validada la ubicación de tu evento.",
  quoted: null,
};

const toDate = (raw: string) =>
  new Date(raw.includes("T") ? raw : `${raw}T00:00:00`);

const toTime = (payment: Payment) => {
  const time = toDate(payment?.receivedAt ?? "").getTime();
  return Number.isNaN(time) ? 0 : time;
};

export const formatPaymentDate = (raw: string) => {
  const date = toDate(raw);
  return Number.isNaN(date.getTime()) ? "—" : formatLongSpanishDate(date);
};

/** What was paid and what is left. Shared by the page and its PDF. */
export const getReservationFinance = ({
  contract,
  payments,
  paidAmount,
  balanceDue,
}: Pick<
  GetContractByIdResponse,
  "contract" | "payments" | "paidAmount" | "balanceDue"
>) => {
  const sorted = [...(payments ?? [])].sort((a, b) => toTime(a) - toTime(b));
  const paid = sorted.length
    ? sorted.reduce((sum, payment) => sum + (payment?.amount ?? 0), 0)
    : (paidAmount ?? 0);
  const transportStatus = contract.transportStatus ?? "pending_quote";
  const transportAmount =
    transportStatus === "quoted" ? Number(contract.transportAmount ?? 0) : 0;
  const balance =
    balanceDue ?? Math.max(0, contract.total + transportAmount - paid);

  return {
    payments: sorted,
    paid,
    transportStatus,
    transportAmount,
    transportNote: TRANSPORT_NOTES[transportStatus] ?? null,
    balance,
    isSettled: balance <= 0,
  };
};
