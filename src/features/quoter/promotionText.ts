import { formatPrice } from "../catalog/utils";
import type { QuoterPromotion } from "./types";

export const benefitText = (promotion: QuoterPromotion) => {
  if (promotion.type === "percent") return `${promotion.value}% de descuento`;
  if (promotion.type === "amount")
    return `${formatPrice(promotion.value)} de descuento`;
  return `Regalo: ${(promotion.giftService ?? promotion.giftProduct)?.name}`;
};
