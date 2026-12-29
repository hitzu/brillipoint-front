import type { QuoteSummaryData } from "./types";

export const formatDay = (day: string) =>
  new Date(`${day}T00:00:00`).toLocaleDateString("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/** Day and time of something that happened, as read in Mexico City. */
export const formatMoment = (moment: string) =>
  new Date(moment).toLocaleString("es-MX", {
    timeZone: "America/Mexico_City",
    dateStyle: "long",
    timeStyle: "short",
  });

/** Last day of a quote that lasts these days, as the server counts them. */
export const expiryDay = (days: number) => {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(Date.now());
  const day = new Date(`${today}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
};

export const quoteStatus = ({ status, expired }: QuoteSummaryData) => {
  if (status === "cancelled") return { label: "Cancelada", variant: "danger" };
  if (expired) return { label: "Vencida", variant: "warning" };
  return { label: "Vigente", variant: "success" };
};

export const publicQuotePath = (token: string) => `/reserva/${token}`;

/** Shown in the list as expired. A quote already sold is not pending. */
export const isExpired = (quote: QuoteSummaryData) =>
  quote.contractId === null && quoteStatus(quote).label === "Vencida";
