export const PHONE_DIGITS_LENGTH = 10;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function onlyDigits(value: string) {
  return value.replace(/\D/g, "");
}

export function sanitizePhoneInput(value: string) {
  return onlyDigits(value).slice(0, PHONE_DIGITS_LENGTH);
}

/**
 * Digits of a phone field after an edit. Digits past the tenth are ignored
 * instead of cutting the number, which would leave a different phone; a pasted
 * country code (52 or 521) is dropped.
 */
export function limitPhoneInput(value: string, previous: string) {
  const digits = onlyDigits(value).replace(/^521?(?=\d{10}$)/, "");
  const shortened = digits.length < onlyDigits(previous).length;
  return digits.length <= PHONE_DIGITS_LENGTH || shortened ? digits : previous;
}

export function isValidEmailFormat(value: string) {
  const normalized = value.trim();
  return normalized.length === 0 || EMAIL_REGEX.test(normalized);
}

export function isValidPhoneLength(value: string) {
  const normalized = onlyDigits(value);
  return normalized.length === 0 || normalized.length === PHONE_DIGITS_LENGTH;
}
