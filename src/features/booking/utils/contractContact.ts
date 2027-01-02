import type { PublicContractContact } from "../../../interfaces";

const COMPLETE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_DIGITS = 10;

/** What the client typed, ready to send and remember; null while incomplete. */
export const normalizeContactInput = (raw: string): string | null => {
  const value = raw.trim();
  if (value.includes("@")) return COMPLETE_EMAIL.test(value) ? value : null;
  const digits = value.replace(/\D/g, "");
  return digits.length >= PHONE_DIGITS ? digits : null;
};

export const toPublicContact = (value: string): PublicContractContact =>
  value.includes("@") ? { email: value } : { phone: value };

/** The API already masks it; a raw number never reaches the screen whole. */
export const phoneHint = (phone: string | null | undefined): string | null => {
  const value = (phone ?? "").trim();
  if (value.includes("*")) return /\d/.test(value) ? value : null;
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  return `${"*".repeat(Math.max(digits.length - 4, 0))}${digits.slice(-4)}`;
};

export const emailHint = (email: string | null | undefined): string | null => {
  const value = (email ?? "").trim();
  return value.includes("*") && value.includes("@") ? value : null;
};
