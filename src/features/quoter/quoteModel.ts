import type { ComponentRow } from "../catalog/components/ComponentsField";
import type { CatalogProduct, CatalogService } from "../catalog/types";
import type {
  Adjustment,
  AdjustmentType,
  CalculatePayload,
  QuoteDiscount,
  QuoteItemInput,
  QuoterPromotion,
  QuoteTemplate,
  QuoteTemplateItem,
  SavedQuoteItem,
  TemplateComponentInput,
  TemplateItemInput,
  UnavailableReason,
} from "./types";

export interface DraftAdjustment {
  key: number;
  type: AdjustmentType;
  value: string;
  /** Promotion that preloaded it. */
  label?: string;
  /** Lines discounted together by one package promotion. Draft only. */
  group?: number;
}

export interface DraftLine {
  key: number;
  productId: number | null;
  serviceId: number | null;
  name: string;
  quantity: string;
  unitPrice: string;
  giftUnits: string;
  discounts: DraftAdjustment[];
  components: ComponentRow[];
  detail: string;
  /** Included items differ from the catalog, so a template has to keep them. */
  customized?: boolean;
  /** Why it cannot be sold. The line stays so a template keeps the reference. */
  blocked?: string;
  /** Added by a gift promotion. */
  promotional?: boolean;
  /** Gift promotion applied to this line, including an existing item. Draft only. */
  promotionName?: string;
  /** Concept already offered in a saved quote. */
  itemId?: number;
}

let lastKey = 0;
export const nextKey = () => ++lastKey;

const baseLine = (
  name: string,
  suggestedPrice: number | null,
  quantity: string
) => ({
  key: nextKey(),
  name,
  quantity,
  unitPrice: suggestedPrice === null ? "" : String(suggestedPrice),
  giftUnits: "",
  discounts: [],
  detail: "",
});

const toRows = (
  components: NonNullable<QuoteTemplateItem["components"]>
): ComponentRow[] =>
  components.map((component) => ({
    productId: component.productId,
    name: component.product?.name ?? "",
    quantity: component.quantity ?? "",
    text: component.text ?? "",
  }));

export const productLine = (
  product: CatalogProduct,
  quantity: string
): DraftLine => ({
  ...baseLine(product.name, product.suggestedPrice, quantity),
  productId: product.id,
  serviceId: null,
  components: [],
});

export const serviceLine = (
  service: CatalogService,
  quantity: string
): DraftLine => ({
  ...baseLine(service.name, service.suggestedPrice, quantity),
  productId: null,
  serviceId: service.id,
  components: toRows(service.components),
});

export const isPositiveInteger = (value: string) =>
  /^\d+$/.test(value) && Number(value) > 0;
export const isWholeOrEmpty = (value: string) =>
  value === "" || /^\d+$/.test(value);
export const isMoneyOrEmpty = (value: string) =>
  value === "" || Number(value) >= 0;

const isValid = (line: DraftLine) =>
  isPositiveInteger(line.quantity) &&
  isWholeOrEmpty(line.giftUnits) &&
  isMoneyOrEmpty(line.unitPrice);

const toAdjustment = ({ type, value }: DraftAdjustment): Adjustment => ({
  type,
  value: Number(value),
});

/** Returns null while there is nothing to calculate or a field is invalid. */
export const toPayload = (
  lines: DraftLine[],
  discounts: DraftAdjustment[]
): CalculatePayload | null => {
  const adjustments = [
    ...discounts,
    ...lines.flatMap((line) => line.discounts),
  ];
  if (!lines.length || !lines.every(isValid)) return null;
  if (!adjustments.every(({ value }) => value !== "" && Number(value) >= 0))
    return null;
  return {
    lines: lines.map((line) => ({
      quantity: Number(line.quantity),
      unitPrice: line.unitPrice === "" ? null : Number(line.unitPrice),
      giftUnits: Number(line.giftUnits),
      discounts: line.discounts.map(toAdjustment),
    })),
    discounts: discounts.map(toAdjustment),
  };
};

const BLOCKED_REASONS: Record<UnavailableReason, string> = {
  SERVICE_INACTIVE: "El servicio está desactivado.",
  INACTIVE_PRODUCT: "Tiene un producto incluido desactivado.",
  PRODUCT_INACTIVE: "El producto está desactivado.",
};

export const blockedReason = (reasons: UnavailableReason[]) =>
  reasons.map((reason) => BLOCKED_REASONS[reason]).join(" ") || undefined;

/** Takes the current catalog data that comes with the saved item. */
export const templateLine = (item: QuoteTemplateItem): DraftLine => {
  const quantity = String(item.quantity);
  const line = item.service
    ? serviceLine(item.service, quantity)
    : productLine(item.product as CatalogProduct, quantity);
  return {
    ...line,
    ...(item.components && {
      components: toRows(item.components),
      customized: true,
    }),
    blocked: blockedReason(item.unavailableReasons),
  };
};

const isValidRow = (row: ComponentRow) =>
  row.productId === null
    ? row.text.trim() !== ""
    : isPositiveInteger(String(row.quantity));

export const canSaveAsTemplate = (lines: DraftLine[]) =>
  lines.length > 0 &&
  lines.every(
    (line) =>
      isPositiveInteger(line.quantity) && line.components.every(isValidRow)
  );

const toComponents = (line: DraftLine): TemplateComponentInput[] => {
  const detail = line.detail.trim();
  return [
    ...line.components.map((row) =>
      row.productId !== null
        ? { productId: row.productId, quantity: Number(row.quantity) }
        : { text: row.text.trim() }
    ),
    ...(detail ? [{ text: detail }] : []),
  ];
};

/** Prices, gifts and discounts never go into a template. */
export const toTemplateItems = (lines: DraftLine[]): TemplateItemInput[] =>
  lines.map((line) => {
    const quantity = Number(line.quantity);
    if (line.serviceId === null)
      return { productId: line.productId as number, quantity };
    if (!line.customized && !line.detail.trim())
      return { serviceId: line.serviceId, quantity };
    return {
      serviceId: line.serviceId,
      quantity,
      components: toComponents(line),
    };
  });

export const promotionAdjustment = (
  promotion: QuoterPromotion
): DraftAdjustment => ({
  key: nextKey(),
  type: promotion.type as AdjustmentType,
  value: String(promotion.value),
  label: promotion.name,
});

export const courtesyLine = (
  promotion: QuoterPromotion,
  units: string
): DraftLine => ({
  ...(promotion.giftService
    ? serviceLine(promotion.giftService, units)
    : productLine(promotion.giftProduct as CatalogProduct, units)),
  giftUnits: units,
  promotional: true,
  promotionName: promotion.name,
});

/** Names of the promotions the sale already has. */
export const appliedPromotions = (
  lines: DraftLine[],
  discounts: DraftAdjustment[]
) =>
  [
    ...discounts.map((discount) => discount.label),
    ...lines.flatMap((line) => line.discounts.map(({ label }) => label)),
    ...lines
      .filter(
        (line) =>
          Number(line.giftUnits) > 0 && (line.promotional || line.promotionName)
      )
      .map((line) => line.promotionName ?? line.name),
  ].filter(
    (name, index, all): name is string => !!name && all.indexOf(name) === index
  );

/** A line already selling the gifted element that still has units to bonify. */
export const giftTarget = (lines: DraftLine[], promotion: QuoterPromotion) =>
  lines.find(
    (line) =>
      !line.blocked &&
      line.serviceId === promotion.giftServiceId &&
      line.productId === promotion.giftProductId &&
      Number(line.giftUnits) < Number(line.quantity)
  );

/** Promotional courtesies are negotiation, so a template never keeps them. */
export const isCourtesy = (line: DraftLine) =>
  !!line.promotional && Number(line.giftUnits) >= Number(line.quantity);

export const draftDiscount = ({
  type,
  value,
  label,
}: QuoteDiscount): DraftAdjustment => ({
  key: nextKey(),
  type,
  value: String(value),
  label,
});

/** Restore the attempted offer; catalog data supplies labels, never new prices. */
export const offerLine = (
  item: QuoteItemInput,
  products: CatalogProduct[],
  services: CatalogService[]
): DraftLine => {
  const quantity = String(item.quantity);
  // Missing catalog entries must remain visible, not disappear from the sale.
  const fallback = {
    id: (item.serviceId ?? item.productId) as number,
    name:
      item.serviceId !== undefined
        ? `Servicio #${item.serviceId}`
        : `Producto #${item.productId}`,
    description: "",
    suggestedPrice: item.unitPrice,
    active: false,
  };
  const line =
    item.serviceId !== undefined
      ? serviceLine(
          services.find((service) => service.id === item.serviceId) ?? {
            ...fallback,
            components: [],
            availableForSale: false,
            unavailableReasons: [],
          },
          quantity
        )
      : productLine(
          products.find((product) => product.id === item.productId) ?? fallback,
          quantity
        );
  return {
    ...line,
    ...(item.id !== undefined && { itemId: item.id }),
    unitPrice: String(item.unitPrice),
    giftUnits: String(item.giftUnits),
    promotional: item.promotional,
    discounts: item.discounts.map(draftDiscount),
    ...(item.components !== undefined && {
      customized: true,
      components: item.components.map((component) => ({
        productId: component.productId ?? null,
        name:
          component.productId === undefined
            ? ""
            : (products.find((product) => product.id === component.productId)
                ?.name ?? `Producto #${component.productId}`),
        quantity: component.quantity ?? "",
        text: component.text ?? "",
      })),
    }),
  };
};

export const quoteLine = (item: SavedQuoteItem): DraftLine => ({
  key: nextKey(),
  itemId: item.id,
  productId: item.productId,
  serviceId: item.serviceId,
  name: item.name,
  quantity: String(item.quantity),
  unitPrice: String(item.unitPrice),
  giftUnits: item.giftUnits ? String(item.giftUnits) : "",
  promotional: item.promotional,
  discounts: item.discounts.map(draftDiscount),
  components: item.components.map((component) => ({
    productId: component.productId ?? null,
    name: component.name ?? "",
    quantity: component.quantity ?? "",
    text: component.text ?? "",
  })),
  detail: "",
});

export const toQuoteDiscount = ({
  type,
  value,
  label,
}: DraftAdjustment): QuoteDiscount => ({
  type,
  value: Number(value),
  ...(label && { label }),
});

/** Components travel only when the seller changed them. */
export const toQuoteItems = (lines: DraftLine[]): QuoteItemInput[] =>
  lines.map((line) => ({
    ...(line.itemId !== undefined && { id: line.itemId }),
    ...(line.serviceId === null
      ? { productId: line.productId as number }
      : { serviceId: line.serviceId }),
    quantity: Number(line.quantity),
    unitPrice: Number(line.unitPrice),
    giftUnits: Number(line.giftUnits),
    promotional: !!line.promotional,
    discounts: line.discounts.map(toQuoteDiscount),
    ...(line.serviceId !== null &&
      (line.customized || line.detail.trim()) && {
        components: toComponents(line),
      }),
  }));

/** List price of a package; unknown when any of its concepts has none. */
export const packagePrice = ({ items }: QuoteTemplate) =>
  items.reduce<number | null>((sum, item) => {
    const price = (item.product ?? item.service)?.suggestedPrice;
    return sum === null || price == null ? null : sum + price * item.quantity;
  }, 0);

/** The promotion a package applies, or why it cannot. */
export const packagePromotion = (
  template: QuoteTemplate,
  promotions: QuoterPromotion[]
): { promotion?: QuoterPromotion; problem?: string } => {
  if (!template.expoPromotionId) return {};
  const promotion = promotions.find(
    ({ id }) => id === template.expoPromotionId
  );
  if (!promotion) return { problem: "La promoción ya no existe." };
  if (!promotion.active) return { problem: "La promoción está desactivada." };
  const problem =
    blockedReason(promotion.unavailableReasons) ??
    (promotion.type === "gift" && !template.expoGiftUnits
      ? "La promoción de regalo no tiene unidades de regalo."
      : undefined);
  return problem ? { problem } : { promotion };
};
