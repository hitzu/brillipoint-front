import { formatLongSpanishDate } from "@common/dates";
import { translateContractSlotPurpose } from "@common/translations";
import logoDark from "@assets/images/logo-experience-black.png";
import type {
  Contract,
  ContractSale,
  GetContractByIdResponse,
  Note,
} from "../../../interfaces";
import { translatePaymentMethod } from "../../../shared/constants/paymentMethods";
import { formatContractAmount } from "../../../shared/utils/formatContractAmount";
import { formatPrice } from "../../catalog/utils";
import { getDiscountLabel } from "../../quoter/discountLabel";
import type { PublicQuoteLine, PublicQuoteOffer } from "../../quoter/types";
import {
  CANCELLED_CONTRACT_NOTICE,
  QUOTE_NOTICE_TITLE,
  QUOTE_TRANSPORT_NOTE,
  quoteNoticeText,
  quoteTransportText,
} from "../utils/publicNotices";
import { getLegacyQuoteValidity, isLegacyQuote } from "../utils/legacyQuote";
import { getPackageProductNames } from "../utils/packageProducts";
import {
  formatReservationDate,
  ReservationDateRow,
  toQuoteDates,
  toReservationDates,
} from "../utils/reservationDates";
import {
  formatPaymentDate,
  getReservationFinance,
  PRICES_NOTE,
} from "../utils/reservationFinance";

interface SheetRow {
  label: string;
  value: string;
}

interface SheetLine {
  name: string;
  price: string;
  /** Struck through: the price before gifts and discounts. */
  wasPrice?: string;
  details: string[];
}

/** The summary of a quote or a contract, ready to print. It has no terms. */
export interface ReservationSheet {
  title: "Cotización" | "Contrato";
  brand: { name: string; logoUrl: string | null };
  folio: string;
  downloadedOn: string;
  link: string;
  notice: { title?: string; text: string } | null;
  client: SheetRow[];
  dates: SheetRow[];
  services: SheetLine[];
  discounts: SheetRow[];
  extras: SheetLine[];
  money: SheetRow[];
  moneyNotes: string[];
  /** Only on quotes that already know it; it is not part of the money. */
  transport: string | null;
  payments: (SheetRow & { detail: string })[];
  notes: string[];
}

export interface SheetContext {
  token: string;
  link: string;
  now?: Date;
}

const toHeader = ({ token, link, now = new Date() }: SheetContext) => ({
  folio: token.slice(0, 4).toUpperCase(),
  downloadedOn: formatLongSpanishDate(now),
  link,
});

const toDateRows = (dates: ReservationDateRow[]): SheetRow[] =>
  dates.map((row) => ({
    label: translateContractSlotPurpose(row.purpose),
    value: formatReservationDate(row),
  }));

const toSoldLine = (line: PublicQuoteLine): SheetLine => ({
  name: line.name,
  price: formatPrice(line.total),
  ...(line.total < line.initial && { wasPrice: formatPrice(line.initial) }),
  details: [
    `${line.quantity} × ${formatPrice(line.unitPrice)}`,
    ...(line.giftUnits > 0
      ? [`${line.giftUnits} de cortesía (–${formatPrice(line.gift)})`]
      : []),
    ...line.discounts.map(
      (discount, index) =>
        `${getDiscountLabel(discount)}: –${formatPrice(
          line.discountAmounts[index] ?? 0,
        )}`,
    ),
    ...line.components.map((component) =>
      component.name
        ? `${component.quantity} ${component.name}`
        : (component.text ?? ""),
    ),
  ],
});

const toSold = (
  sale: Pick<ContractSale, "items" | "discounts" | "discountAmounts">,
) => ({
  services: sale.items.map(toSoldLine),
  discounts: sale.discounts.map((discount, index) => ({
    label: getDiscountLabel(discount),
    value: `–${formatPrice(sale.discountAmounts[index] ?? 0)}`,
  })),
});

const toTotals = ({
  subtotal,
  discountTotal,
  total,
  origin,
}: Pick<
  Contract,
  "subtotal" | "discountTotal" | "total" | "origin"
>): SheetRow[] => [
  ...(discountTotal > 0
    ? [
        { label: "Subtotal", value: formatContractAmount(subtotal, origin) },
        {
          label: "Descuentos",
          value: `–${formatContractAmount(discountTotal, origin)}`,
        },
      ]
    : []),
  { label: "Total", value: `${formatContractAmount(total, origin)} MXN` },
];

/** A line of the previous system, whose prices are frozen in snapshots. */
const toSnapshotLine = (
  item: {
    quantity: number;
    basePriceSnapshot: number;
    discountPercentageSnapshot: number;
    finalPriceSnapshot: number;
  },
  name: string,
  isGift: boolean,
  products: string[],
): SheetLine => {
  const quantity = item.quantity ?? 1;
  const discount = isGift ? 0 : (item.discountPercentageSnapshot ?? 0);
  const price = (amount: number) => formatContractAmount(amount, "legacy");
  return {
    name: quantity > 1 ? `${name} ×${quantity}` : name,
    price: price(item.finalPriceSnapshot ?? 0),
    ...(discount > 0 && {
      wasPrice: price((item.basePriceSnapshot ?? 0) * quantity),
    }),
    details: [
      ...(discount > 0 ? [`${discount}% off`] : []),
      ...(isGift ? ["Regalo"] : []),
      ...products,
    ],
  };
};

export const buildQuoteSheet = (
  quote: PublicQuoteOffer,
  context: SheetContext,
): ReservationSheet => {
  const transport = quoteTransportText(quote);
  return {
    ...toHeader(context),
    ...toSold(quote),
    title: "Cotización",
    brand: quote.brand,
    notice: { title: QUOTE_NOTICE_TITLE, text: quoteNoticeText(quote) },
    client: [{ label: "Nombre", value: quote.customerName }],
    dates: toDateRows(toQuoteDates(quote)),
    extras: [],
    money: toTotals({
      subtotal: quote.initial,
      discountTotal: quote.savings,
      total: quote.total,
      origin: "quoter",
    }),
    moneyNotes: transport ? [PRICES_NOTE] : [PRICES_NOTE, QUOTE_TRANSPORT_NOTE],
    transport,
    payments: [],
    notes: [],
  };
};

export const buildContractSheet = (
  data: GetContractByIdResponse,
  notes: Note[],
  context: SheetContext,
): ReservationSheet => {
  const { contract, sale } = data;
  const isQuote = isLegacyQuote(data);
  const cancelled = Boolean(sale) && contract.status === "cancelled";
  const finance = getReservationFinance(data);
  const money = (amount: number) =>
    formatContractAmount(amount, contract.origin);

  const balance: SheetRow = finance.isSettled
    ? { label: "Estado", value: "Pagado en su totalidad" }
    : {
        label: "Saldo a pagar el día del evento",
        value: `${money(finance.balance)} MXN${
          finance.transportStatus === "pending_quote"
            ? " + traslado por confirmar"
            : ""
        }`,
      };

  return {
    ...toHeader(context),
    title: isQuote ? "Cotización" : "Contrato",
    brand: sale?.brand ?? { name: "Brillipoint", logoUrl: logoDark.src },
    notice: isQuote
      ? {
          title: QUOTE_NOTICE_TITLE,
          text: quoteNoticeText(
            getLegacyQuoteValidity(contract.createdAt, context.now),
          ),
        }
      : cancelled
        ? { text: CANCELLED_CONTRACT_NOTICE }
        : null,
    client: [
      { label: "Nombre", value: contract.clientName || "—" },
      { label: "Email", value: contract.clientEmail || "—" },
      { label: "Teléfono", value: contract.clientPhone || "—" },
    ],
    dates: toDateRows(
      toReservationDates(contract.createdAt, data.bookings, Boolean(sale)),
    ),
    ...(sale
      ? toSold(sale)
      : {
          services: (data.packages ?? []).map((item) =>
            toSnapshotLine(
              item,
              item.nameSnapshot ?? item.package?.name ?? "Paquete",
              false,
              getPackageProductNames(item),
            ),
          ),
          discounts: [],
        }),
    extras: (data.extras ?? []).map((item) =>
      toSnapshotLine(
        item,
        item.nameSnapshot ?? item.extra?.name ?? "Extra",
        Boolean(item.isGift),
        (item.deliverables ?? []).map(({ name, quantity }) =>
          quantity > 1 ? `${name} ×${quantity}` : name,
        ),
      ),
    ),
    money: [
      ...toTotals(contract),
      cancelled
        ? { label: "Pagos cancelados", value: money(finance.paid) }
        : { label: "Pagos recibidos", value: `–${money(finance.paid)}` },
      ...(finance.transportStatus === "quoted"
        ? [{ label: "Traslado", value: `+${money(finance.transportAmount)}` }]
        : []),
      ...(cancelled ? [] : [balance]),
    ],
    moneyNotes: [
      PRICES_NOTE,
      ...(finance.transportNote ? [finance.transportNote] : []),
    ],
    transport: null,
    payments: finance.payments.map((payment, index) => ({
      label: `Pago ${index + 1} · ${formatPaymentDate(payment.receivedAt ?? "")}`,
      value: money(payment.amount ?? 0),
      detail: `${translatePaymentMethod(payment.method)}${
        payment.reference ? ` · Referencia: ${payment.reference}` : ""
      }`,
    })),
    notes: notes.map((note) => note.content),
  };
};
