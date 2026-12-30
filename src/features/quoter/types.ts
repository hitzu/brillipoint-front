import type { ContractTransportStatus } from "../../interfaces/contracts";
import type { PaymentMethod } from "../../interfaces/payments";
import type { CatalogProduct, CatalogService } from "../catalog/types";

export type AdjustmentType = "percent" | "amount";

export interface Adjustment {
  type: AdjustmentType;
  value: number;
}

export interface CalculatePayload {
  lines: {
    quantity: number;
    unitPrice: number | null;
    giftUnits?: number;
    discounts?: Adjustment[];
  }[];
  discounts?: Adjustment[];
}

export type QuoteWarning =
  | { code: "PRICE_MISSING" | "GIFT_CAPPED"; line: number }
  | { code: "DISCOUNT_CAPPED"; line?: number; discount: number };

export interface QuoteLineResult {
  initial: number | null;
  gift: number;
  discounts: number[];
  total: number | null;
}

export interface QuoteResult {
  lines: QuoteLineResult[];
  discounts: number[];
  initial: number;
  savings: number;
  total: number;
  complete: boolean;
  warnings: QuoteWarning[];
}

export type UnavailableReason =
  "SERVICE_INACTIVE" | "INACTIVE_PRODUCT" | "PRODUCT_INACTIVE";

export interface TemplateComponentInput {
  productId?: number;
  quantity?: number;
  text?: string;
}

export interface TemplateItemInput {
  productId?: number;
  serviceId?: number;
  quantity: number;
  components?: TemplateComponentInput[];
}

export interface QuoteTemplateItem {
  productId: number | null;
  serviceId: number | null;
  quantity: number;
  components: Omit<CatalogService["components"][number], "id">[] | null;
  product: CatalogProduct | null;
  service: CatalogService | null;
  unavailableReasons: UnavailableReason[];
}

export interface QuoteTemplate {
  id: number;
  name: string;
  active: boolean;
  /** Promotion applied when this package is sold at an Expo. */
  expoPromotionId: number | null;
  expoGiftUnits: number | null;
  items: QuoteTemplateItem[];
}

export type PromotionType = AdjustmentType | "gift";

export interface QuoterPromotion {
  id: number;
  name: string;
  type: PromotionType;
  value: number | null;
  giftProductId: number | null;
  giftServiceId: number | null;
  active: boolean;
  giftProduct: CatalogProduct | null;
  giftService: CatalogService | null;
  unavailableReasons: UnavailableReason[];
}

export interface PromotionInput {
  name?: string;
  active?: boolean;
  type?: PromotionType;
  value?: number;
  giftProductId?: number;
  giftServiceId?: number;
}

export interface QuoteComponent {
  productId?: number | null;
  name: string | null;
  quantity: number | null;
  text: string | null;
}

export interface QuoteDiscount extends Adjustment {
  label?: string;
}

export interface SavedQuoteItem {
  id: number;
  productId: number | null;
  serviceId: number | null;
  name: string;
  quantity: number;
  unitPrice: number;
  giftUnits: number;
  promotional: boolean;
  discounts: QuoteDiscount[];
  discountAmounts: number[];
  initial: number;
  gift: number;
  total: number;
  components: QuoteComponent[];
}

export type LeadSource =
  | "facebook"
  | "instagram"
  | "bodas_com"
  | "referral"
  | "past_event"
  | "expo"
  | "other";

export type FollowUpReason =
  "price" | "other_service" | "date" | "comparing" | "no_answer" | "other";

export interface FollowUpInput {
  reason: FollowUpReason;
  comment: string | null;
}

export interface QuoteFollowUp extends FollowUpInput {
  id: number;
  createdAt: string;
  author: string;
}

export interface QuoteSummaryData {
  contractId: number | null;
  id: number;
  token: string;
  brandId: number;
  brand: { name: string; logoUrl: string | null };
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  eventDate: string | null;
  startTime: string | null;
  endTime: string | null;
  validUntil: string;
  status: "active" | "cancelled";
  expired: boolean;
  total: number;
  /** Null when the quote was made before it was asked. */
  leadSource: LeadSource | null;
  lastFollowUp: QuoteFollowUp | null;
}

export interface QuoteTransport {
  transportStatus: ContractTransportStatus;
  /** Approximate and never part of the total. Only set when quoted. */
  transportAmount: number | null;
}

export interface SavedQuote extends QuoteSummaryData, QuoteTransport {
  /** Newest first. */
  followUps: QuoteFollowUp[];
  discounts: QuoteDiscount[];
  discountAmounts: number[];
  initial: number;
  savings: number;
  items: SavedQuoteItem[];
}

export interface QuoteItemInput {
  id?: number;
  productId?: number;
  serviceId?: number;
  quantity: number;
  unitPrice: number;
  giftUnits: number;
  promotional: boolean;
  discounts: QuoteDiscount[];
  components?: TemplateComponentInput[];
}

export interface QuoteInput extends QuoteTransport {
  brandId: number;
  /** Required to create. Omitted in an edit, the stored one stays. */
  leadSource?: LeadSource;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  eventDate: string | null;
  startTime: string | null;
  endTime: string | null;
  discounts: QuoteDiscount[];
  items: QuoteItemInput[];
}

export type PublicQuoteLine = Pick<
  SavedQuoteItem,
  | "name"
  | "quantity"
  | "unitPrice"
  | "giftUnits"
  | "promotional"
  | "discounts"
  | "discountAmounts"
  | "initial"
  | "gift"
  | "total"
> & { components: Pick<QuoteComponent, "name" | "quantity" | "text">[] };

export interface PublicQuoteRule {
  number: number;
  title: string;
  content: string;
  example: string | null;
  summary: string | null;
}

export interface PublicQuoteOffer extends QuoteTransport {
  status: "active";
  expired: boolean;
  validUntil: string;
  brand: QuoteSummaryData["brand"];
  customerName: string;
  eventDate: string | null;
  startTime: string | null;
  endTime: string | null;
  items: PublicQuoteLine[];
  discounts: QuoteDiscount[];
  discountAmounts: number[];
  initial: number;
  savings: number;
  total: number;
  rules: PublicQuoteRule[];
}

export type PublicQuote =
  PublicQuoteOffer | { status: "cancelled"; brand: QuoteSummaryData["brand"] };

export interface ContractConfirmation {
  confirmationKey: string;
  userId: number;
  quoteId?: number;
  clientName?: string;
  clientPhone?: string;
  clientEmail?: string;
  eventDate?: string;
  startTime?: string;
  endTime?: string;
  offer?: Pick<QuoteInput, "brandId" | "items" | "discounts">;
  deposit: { amount: number; method: PaymentMethod };
}
