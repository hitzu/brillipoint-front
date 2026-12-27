import type { QuoteDiscount } from "./types";

export const getDiscountLabel = ({ label, type, value }: QuoteDiscount) =>
  label || (type === "percent" ? `Descuento ${value}%` : "Descuento");
