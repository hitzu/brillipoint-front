import { formatYMD } from "../../booking-agenda/utils/businessDate";

const VALID_DAYS = 5;

/** Unpaid contracts of the previous system are valid for five calendar days. */
export const getLegacyQuoteValidity = (
  createdAt: string,
  now: Date = new Date(),
): { validUntil: string | null; expired: boolean } => {
  const end = new Date(createdAt);
  if (Number.isNaN(end.getTime())) return { validUntil: null, expired: false };
  end.setDate(end.getDate() + VALID_DAYS);
  end.setHours(23, 59, 59, 999);
  return {
    validUntil: formatYMD(end.getFullYear(), end.getMonth() + 1, end.getDate()),
    expired: now > end,
  };
};
