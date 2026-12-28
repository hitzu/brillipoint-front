import type { PublicQuote, PublicQuoteOffer } from "../features/quoter/types"
import { Extra } from "./extras";
import { Package } from "./packages";
import { Payment } from "./payments";
import { Promotion } from "./promotions";
import { Slot } from "./slots";

export type ContractTransportStatus = "included" | "pending_quote" | "quoted";

export interface Contract {
  id: number;
  createdAt: string;
  status: string;
  /** `quoter` for contracts born from a sale in the quoter or the expo. */
  origin?: "legacy" | "quoter";
  clientName: string;
  clientPhone: string | null;
  clientEmail: string | null;
  subtotal: number;
  discountTotal: number;
  total: number;
  transportStatus?: ContractTransportStatus;
  transportAmount?: number | null;
  sku: string;
  totalAmount: number;
  token: string;
  /** Only in the contract list. */
  bookings?: ContractBooking[];
  /** Only in the contract list and the internal detail; `null` when the contract has no event yet. */
  eventToken?: string | null;
}

/** A product delivered under a contract line, frozen when the contract was created. */
export interface DeliverableItem {
  productId: number;
  name: string;
  quantity: number;
}

export interface ContractPackages {
  id: number;
  contractId: number;
  packageId: number;
  quantity: number;
  nameSnapshot: string;
  basePriceSnapshot: number;
  discountPercentageSnapshot: number;
  finalPriceSnapshot: number;
  package: Package;
  promotion: Promotion | null;
  deliverables?: DeliverableItem[];
}

export interface ContractExtra {
  id: number;
  contractId: number;
  extraId: number;
  contractPackageId: number;
  quantity: number;
  nameSnapshot: string;
  basePriceSnapshot: number;
  discountPercentageSnapshot: number;
  finalPriceSnapshot: number;
  extra: Extra;
  promotion: Promotion | null;
  isGift?: boolean;
  deliverables?: DeliverableItem[];
}

/** @deprecated Contracts now expose `bookings`; kept only for legacy views. */
export interface ContractSlot {
  id: number;
  purpose: string;
  slotId: number;
  contractId: number;
  slot: Slot;
}

export interface ContractBooking {
  id: number;
  status: string;
  purpose: string | null;
  eventDate: string;
  serviceStartsAt: string;
  serviceEndsAt: string;
  title: string | null;
  venueName: string | null;
}

export type ContractSale = Pick<
  PublicQuoteOffer,
  "items" | "discounts" | "discountAmounts" | "rules"
> & { brand: PublicQuote["brand"] }

export interface GetContractByIdResponse {
  contract: Contract;
  slots?: Slot[];
  items?: ContractPackages[];
  packages: ContractPackages[];
  extras: ContractExtra[];
  payments: Payment[];
  paidAmount: number;
  /** Server-computed: total + quoted transport - payments (never below 0). */
  balanceDue?: number;
  /** @deprecated API sends `[]`; use `bookings`. */
  contractSlots?: ContractSlot[];
  bookings: ContractBooking[]
  /** What was sold, only for contracts born in the quoter. */
  sale?: ContractSale;
}



export interface ContractCompleteResponse {
  contract: Contract;
  slots?: Slot[];
  packages: ContractPackages[];
  extras: ContractExtra[];
  payments: Payment[];
  paidAmount: number;
  /** Server-computed: total + quoted transport - payments (never below 0). */
  balanceDue?: number;
  /** @deprecated API sends `[]`; use `bookings`. */
  contractSlots?: ContractSlot[];
  bookings: ContractBooking[];
}


export interface GenerateContractItem {
  packageId: number;
  quantity: number;
  source?: string;
  clientRef?: string;
}

export interface GenerateContractExtra {
  extraId: number;
  quantity: number;
  packageClientRef?: string;
  isGift?: boolean;
}

export interface GenerateContractPayload {
  userId: number;
  slotId?: number;
  brandId?: number;
  sku: string;
  clientName: string;
  clientPhone: string | null;
  clientEmail: string | null;
  packages: GenerateContractItem[];
  extras?: GenerateContractExtra[];
}
