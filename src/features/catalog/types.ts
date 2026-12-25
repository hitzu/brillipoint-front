export interface CatalogProduct {
  id: number;
  name: string;
  description: string;
  suggestedPrice: number | null;
  active: boolean;
}

export interface ServiceComponent {
  id: number;
  productId: number | null;
  quantity: number | null;
  text: string | null;
  product: CatalogProduct | null;
}

export type UnavailableReason = "SERVICE_INACTIVE" | "INACTIVE_PRODUCT";

export interface CatalogService {
  id: number;
  name: string;
  description: string;
  suggestedPrice: number | null;
  active: boolean;
  components: ServiceComponent[];
  availableForSale: boolean;
  unavailableReasons: UnavailableReason[];
}

export interface CatalogProductPayload {
  name: string;
  description: string;
  suggestedPrice: number | null;
}

export type ServiceComponentInput =
  | { productId: number; quantity: number }
  | { text: string };

export interface CatalogServicePayload extends CatalogProductPayload {
  components: ServiceComponentInput[];
}
