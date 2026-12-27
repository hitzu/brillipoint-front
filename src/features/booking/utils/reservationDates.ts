import type { ContractBooking } from "../../../interfaces";
import { formatLongSpanishDate, parseLocalDate } from "@common/dates";
import { CONTRACT_SLOT_PURPOSE } from "@common/translations";
import type { PublicQuoteOffer } from "../../quoter/types";

export interface ReservationDateRow {
  key: string;
  purpose: string;
  /** YYYY-MM-DD for bookings, ISO timestamp for the creation date. */
  date: string;
  /** "16:00 a 18:00", only when a schedule was agreed. */
  schedule?: string;
}

const eventTime = new Intl.DateTimeFormat("es-MX", {
  timeZone: "America/Mexico_City",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const toSchedule = (booking: ContractBooking): string | undefined => {
  if (!booking.serviceStartsAt || !booking.serviceEndsAt) return undefined;
  const times = [booking.serviceStartsAt, booking.serviceEndsAt].map(
    (value) => new Date(value),
  );
  if (times.some((time) => Number.isNaN(time.getTime()))) return undefined;
  return times.map((time) => eventTime.format(time)).join(" a ");
};

const byEventDate = (a: ContractBooking, b: ContractBooking) =>
  a.eventDate.localeCompare(b.eventDate);

/**
 * Rows for the public reservation "Fechas de los eventos" card:
 * contract creation date first, then each booking by event date.
 */
export const toReservationDates = (
  contractCreatedAt: string,
  bookings: ContractBooking[] | undefined,
  withSchedule = false,
): ReservationDateRow[] => [
  {
    key: CONTRACT_SLOT_PURPOSE.CREATION_DATE,
    purpose: CONTRACT_SLOT_PURPOSE.CREATION_DATE,
    date: contractCreatedAt,
  },
  ...[...(bookings ?? [])].sort(byEventDate).map((booking) => ({
    key: `booking-${booking.id}`,
    purpose: booking.purpose ?? CONTRACT_SLOT_PURPOSE.OTHER,
    date: booking.eventDate,
    ...(withSchedule && { schedule: toSchedule(booking) }),
  })),
];

/** The quoted date as the contract will list it; no date, no rows. */
export const toQuoteDates = ({
  eventDate,
  startTime,
  endTime,
}: Pick<
  PublicQuoteOffer,
  "eventDate" | "startTime" | "endTime"
>): ReservationDateRow[] =>
  eventDate
    ? [
        {
          key: CONTRACT_SLOT_PURPOSE.EVENT,
          purpose: CONTRACT_SLOT_PURPOSE.EVENT,
          date: eventDate,
          schedule:
            startTime && endTime
              ? `${startTime.slice(0, 5)} a ${endTime.slice(0, 5)}`
              : undefined,
        },
      ]
    : [];

// Bookings carry a plain YYYY-MM-DD (calendar day, no timezone); the creation
// date is an ISO timestamp and must be converted to the viewer's local time.
const toDisplayDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseLocalDate(value) : new Date(value);

export const formatReservationDate = ({ date, schedule }: ReservationDateRow) =>
  `${date ? formatLongSpanishDate(toDisplayDate(date)) : "—"}${
    schedule ? `, ${schedule}` : ""
  }`;

/**
 * Main event date (YYYY-MM-DD): earliest event-purpose booking, otherwise
 * the earliest booking of any purpose.
 */
export const getEventDate = (
  bookings: ContractBooking[] | undefined,
): string | null => {
  const sorted = [...(bookings ?? [])].sort(byEventDate);
  const event = sorted.find(
    (booking) => booking.purpose === CONTRACT_SLOT_PURPOSE.EVENT,
  );
  return (event ?? sorted[0])?.eventDate ?? null;
};
