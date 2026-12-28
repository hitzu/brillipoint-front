import type { ContractBooking } from "../../../interfaces";

/** Other appointments of the contract never count as its event. */
export const findEventBooking = (bookings?: ContractBooking[]) =>
  bookings?.find(({ purpose }) => purpose === "event");

/** Civil date (`YYYY-MM-DD`) of the event, or `undefined` without one. */
export const eventDateOf = (bookings?: ContractBooking[]) =>
  findEventBooking(bookings)?.eventDate?.slice(0, 10) || undefined;

/** Formats a civil date without shifting its day by time zone. */
export const formatEventDate = (
  date: string | undefined,
  month: "short" | "long" = "short",
) =>
  date
    ? new Intl.DateTimeFormat("es-MX", {
        day: "2-digit",
        month,
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(`${date}T00:00:00Z`))
    : "Sin fecha";
