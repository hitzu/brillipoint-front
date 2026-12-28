import type { Contract } from "../../../interfaces";
import { toMexicoCityDateTimeInput } from "../../booking-agenda/utils/mexicoCityTime";
import { normalize } from "../../catalog/utils";

const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

const EVENT_READY_STATUSES = ["active", "confirmed"];

export interface ContractOption {
  id: number;
  sku: string;
  clientName: string;
  /** Civil date (`YYYY-MM-DD`) of the event booking. */
  eventDate: string | null;
  day: string | null;
  month: string | null;
  year: string | null;
  schedule: string | null;
  venueName: string | null;
}

/** A current contract that does not have its event yet. */
export const canCreateEvent = (
  contract: Pick<Contract, "status" | "eventToken">,
) => EVENT_READY_STATUSES.includes(contract.status) && !contract.eventToken;

const timeOf = (instant: string) =>
  toMexicoCityDateTimeInput(instant, "").slice(11);

const toOption = (contract: Contract): ContractOption => {
  const booking = contract.bookings?.find(({ purpose }) => purpose === "event");
  const eventDate = booking?.eventDate?.slice(0, 10) ?? null;
  const [year, month, day] = eventDate?.split("-") ?? [];
  return {
    id: contract.id,
    sku: contract.sku,
    clientName: contract.clientName,
    eventDate,
    day: day ?? null,
    month: month ? MONTHS[Number(month) - 1].slice(0, 3) : null,
    year: year ?? null,
    schedule:
      booking?.serviceStartsAt && booking.serviceEndsAt
        ? `${timeOf(booking.serviceStartsAt)} a ${timeOf(booking.serviceEndsAt)}`
        : null,
    venueName: booking?.venueName ?? null,
  };
};

/**
 * Contracts that can get an event: upcoming ones first (nearest first), then
 * past ones (most recent first) and, last, those without an event date.
 */
export const buildContractOptions = (
  contracts: Contract[],
  today: string,
): ContractOption[] => {
  const group = ({ eventDate }: ContractOption) =>
    eventDate === null ? 2 : eventDate < today ? 1 : 0;
  return contracts
    .filter(canCreateEvent)
    .map(toOption)
    .sort((a, b) => {
      const byGroup = group(a) - group(b);
      if (byGroup !== 0 || !a.eventDate || !b.eventDate) return byGroup;
      const byDate = a.eventDate.localeCompare(b.eventDate);
      return group(a) === 1 ? -byDate : byDate;
    });
};

const dateTexts = ({ eventDate, day, month, year }: ContractOption) => {
  if (!eventDate || !day || !year) return [];
  const monthNumber = eventDate.slice(5, 7);
  const shortDay = String(Number(day));
  return [
    eventDate,
    `${day}/${monthNumber}/${year}`,
    `${day} ${month} ${year}`,
    `${shortDay} ${month} ${year}`,
    `${day} de ${MONTHS[Number(monthNumber) - 1]} de ${year}`,
    `${shortDay} ${MONTHS[Number(monthNumber) - 1]} ${year}`,
  ];
};

/** Finds a contract by client, folio, date or venue. */
export const matchesContractSearch = (option: ContractOption, search: string) => {
  const term = normalize(search.trim());
  return [
    option.clientName,
    option.sku,
    option.venueName ?? "",
    ...dateTexts(option),
  ].some((text) => normalize(text).includes(term));
};
