import { describe, expect, it } from "vitest";

import type { GetContractByIdResponse } from "../../../interfaces";
import type { PublicQuoteOffer } from "../../quoter/types";
import { toPdfText } from "./pdfText";
import { buildContractSheet, buildQuoteSheet } from "./reservationSheet";

const TOKEN = "abcd1234-0000-4000-8000-000000000000";
const context = {
  token: TOKEN,
  link: `https://brillipoint.com/reserva/${TOKEN}`,
  now: new Date(2026, 11, 27, 12),
};

const offer = {
  items: [
    {
      name: "Photobooth",
      quantity: 2,
      unitPrice: 4500,
      giftUnits: 1,
      promotional: true,
      discounts: [{ type: "percent", value: 10, label: null }],
      discountAmounts: [450],
      initial: 9000,
      gift: 4500,
      total: 4050,
      components: [
        { name: null, quantity: null, text: "2 horas de servicio" },
        { name: "Álbum de firmas", quantity: 1, text: null },
      ],
    },
  ],
  discounts: [{ type: "amount", value: 500, label: "Expo enero" }],
  discountAmounts: [500],
  rules: [
    {
      number: 1,
      title: "Espacio",
      content: "Dos por dos metros",
      example: null,
      summary: null,
    },
  ],
};
const brand = { name: "Glitter Bar", logoUrl: null };

const quote = {
  ...offer,
  status: "active",
  expired: false,
  validUntil: "2027-01-15",
  brand,
  customerName: "Ana López",
  customerPhone: "5512345678",
  customerEmail: "ana@example.com",
  eventDate: "2027-02-14",
  startTime: "16:00",
  endTime: "18:00",
  initial: 9000,
  savings: 5450,
  total: 3550,
} as unknown as PublicQuoteOffer;

const payments = [
  {
    id: 2,
    amount: 500,
    method: "transfer",
    receivedAt: "2026-12-26",
    reference: "F-9",
  },
  {
    id: 1,
    amount: 1000,
    method: "cash",
    receivedAt: "2026-12-23",
    reference: null,
  },
];

const contract = {
  contract: {
    id: 9,
    token: TOKEN,
    origin: "quoter",
    status: "confirmed",
    clientName: "Ana López",
    clientPhone: "5512345678",
    clientEmail: null,
    subtotal: 9000,
    discountTotal: 5450,
    total: 3550,
    transportStatus: "pending_quote",
    createdAt: "2026-12-23T18:00:00.000Z",
  },
  packages: [],
  extras: [],
  payments,
  paidAmount: 1500,
  balanceDue: 2050,
  bookings: [
    {
      id: 1,
      purpose: "event",
      eventDate: "2027-02-14",
      serviceStartsAt: "2027-02-14T22:00:00.000Z",
      serviceEndsAt: "2027-02-15T00:00:00.000Z",
    },
  ],
  sale: { ...offer, brand },
} as unknown as GetContractByIdResponse;

const legacy = {
  ...contract,
  sale: undefined,
  contract: {
    ...contract.contract,
    origin: "legacy",
    subtotal: 3000,
    discountTotal: 300,
    total: 2700,
  },
  packages: [
    {
      id: 1,
      quantity: 2,
      nameSnapshot: "Brillipoint Signature",
      basePriceSnapshot: 1500,
      discountPercentageSnapshot: 10,
      finalPriceSnapshot: 2700,
      package: { packageProducts: [{ product: { name: "Del catálogo" } }] },
      deliverables: [{ productId: 1, name: "Letrero LED", quantity: 1 }],
    },
    {
      id: 2,
      quantity: 1,
      nameSnapshot: "Paquete anterior",
      basePriceSnapshot: 0,
      discountPercentageSnapshot: 0,
      finalPriceSnapshot: 0,
      package: { packageProducts: [{ product: { name: "Del catálogo" } }] },
    },
  ],
  extras: [
    {
      id: 7,
      quantity: 1,
      nameSnapshot: "Lienzo",
      basePriceSnapshot: 700,
      discountPercentageSnapshot: 0,
      finalPriceSnapshot: 0,
      isGift: true,
      deliverables: [{ productId: 1, name: "Lienzo anfitrión", quantity: 2 }],
    },
  ],
} as unknown as GetContractByIdResponse;

const row = (rows: { label: string; value: string }[], label: string) =>
  rows.find((item) => item.label === label)?.value;

describe("buildQuoteSheet", () => {
  const sheet = buildQuoteSheet(quote, context);

  it("carries brand, folio, download date, title, notice and link", () => {
    expect(sheet).toMatchObject({
      title: "Cotización",
      brand,
      folio: "ABCD",
      link: context.link,
      notice: {
        title: "Esta es tu cotización",
        text: "Tu fecha no está apartada hasta que reserves con tu anticipo. Vigente hasta el 15 de enero de 2027.",
      },
    });
    expect(sheet.downloadedOn).toContain("27 de diciembre de 2026");
  });

  it("says an expired quote is expired", () => {
    const expired = buildQuoteSheet({ ...quote, expired: true }, context);
    expect(expired.notice?.text).toMatch(/ha vencido/);
  });

  it("ends the money with the transport, without adding it to the total", () => {
    expect(row(sheet.money, "Total")).toBe("$3,550 MXN");
    expect(row(sheet.money, "Traslado")).toBeUndefined();
    expect(sheet.moneyNotes.at(-1)).toBe(
      "Traslado por confirmar según la ubicación de tu evento",
    );
    expect(sheet.transport).toBeNull();
  });

  it.each([
    ["included", null, "Traslado incluido sin costo adicional."],
    [
      "quoted",
      1850.5,
      "Traslado aproximado: $1,850.50 MXN. No está incluido en el total.",
    ],
  ] as const)(
    "gives the %s transport its own section, outside the total",
    (transportStatus, transportAmount, shown) => {
      const known = buildQuoteSheet(
        { ...quote, transportStatus, transportAmount },
        context,
      );
      expect(known.transport).toBe(shown);
      expect(known.money).toEqual(sheet.money);
      expect(known.moneyNotes).toEqual(sheet.moneyNotes.slice(0, -1));
    },
  );

  it("never carries phone, email or terms", () => {
    const text = JSON.stringify(sheet);
    expect(text).not.toContain("5512345678");
    expect(text).not.toContain("ana@example.com");
    expect(text).not.toContain("Dos por dos metros");
  });

  it("leaves the dates out when none was quoted", () => {
    expect(
      buildQuoteSheet({ ...quote, eventDate: null }, context).dates,
    ).toEqual([]);
  });
});

describe("buildContractSheet", () => {
  const sheet = buildContractSheet(contract, [], context);

  it("lists what was sold exactly as its quote did", () => {
    const quoted = buildQuoteSheet(quote, context);
    expect(sheet.title).toBe("Contrato");
    expect(sheet.notice).toBeNull();
    expect(sheet.transport).toBeNull();
    expect(sheet.services).toEqual(quoted.services);
    expect(sheet.discounts).toEqual(quoted.discounts);
    expect(sheet.money.slice(0, 3)).toEqual(quoted.money);
    expect(sheet.dates.at(-1)).toEqual(quoted.dates[0]);
    expect(sheet.services[0]).toEqual({
      name: "Photobooth",
      price: "$4,050.00",
      wasPrice: "$9,000.00",
      details: [
        "2 × $4,500.00",
        "1 de cortesía (–$4,500.00)",
        "Descuento 10%: –$450.00",
        "2 horas de servicio",
        "1 Álbum de firmas",
      ],
    });
    expect(sheet.discounts).toEqual([
      { label: "Expo enero", value: "–$500.00" },
    ]);
  });

  it("carries payments in order and the balance", () => {
    expect(row(sheet.money, "Pagos recibidos")).toBe("–$1,500");
    expect(row(sheet.money, "Saldo a pagar el día del evento")).toBe(
      "$2,050 MXN + traslado por confirmar",
    );
    expect(sheet.payments.map(({ value, detail }) => [value, detail])).toEqual([
      ["$1,000", "Efectivo"],
      ["$500", "Transferencia · Referencia: F-9"],
    ]);
  });

  it("still prints a contract that has no client name", () => {
    const { contract: stored } = contract;
    const unnamed = { ...stored, clientName: null as unknown as string };
    const { client } = buildContractSheet(
      { ...contract, contract: unnamed },
      [],
      context,
    );
    expect(row(client, "Nombre")).toBe("—");
  });

  it("adds a quoted transport and says when everything is paid", () => {
    const settled = buildContractSheet(
      {
        ...contract,
        contract: {
          ...contract.contract,
          transportStatus: "quoted",
          transportAmount: 300,
        },
        balanceDue: 0,
      },
      [],
      context,
    );
    expect(row(settled.money, "Traslado")).toBe("+$300");
    expect(row(settled.money, "Estado")).toBe("Pagado en su totalidad");
  });

  it("claims no date and no balance once cancelled", () => {
    const cancelled = buildContractSheet(
      {
        ...contract,
        contract: { ...contract.contract, status: "cancelled" },
      },
      [],
      context,
    );
    expect(cancelled.title).toBe("Contrato");
    expect(cancelled.notice?.text).toBe(
      "Este contrato está cancelado. Tu fecha ya no está reservada.",
    );
    expect(row(cancelled.money, "Pagos cancelados")).toBe("$1,500");
    expect(
      row(cancelled.money, "Saldo a pagar el día del evento"),
    ).toBeUndefined();
  });

  it("keeps services, extras and notes of an earlier contract", () => {
    const earlier = buildContractSheet(
      legacy,
      [{ id: 1, content: "Promo de enero", kind: "public", scope: "contract" }],
      context,
    );
    expect(earlier.title).toBe("Contrato");
    expect(earlier.brand.name).toBe("Brillipoint");
    expect(earlier.services).toEqual([
      {
        name: "Brillipoint Signature ×2",
        price: "$2,700",
        wasPrice: "$3,000",
        details: ["10% off", "Letrero LED"],
      },
      { name: "Paquete anterior", price: "$0", details: ["Del catálogo"] },
    ]);
    expect(earlier.extras).toEqual([
      {
        name: "Lienzo",
        price: "$0",
        details: ["Regalo", "Lienzo anfitrión ×2"],
      },
    ]);
    expect(earlier.notes).toEqual(["Promo de enero"]);
    // Placeholder times of the previous system are not a schedule.
    expect(earlier.dates.at(-1)?.value).not.toContain("16:00");
  });

  it("calls an unpaid earlier contract a quote, as its page does", () => {
    const unpaid = buildContractSheet(
      { ...legacy, payments: [], paidAmount: 0, balanceDue: 2700 },
      [],
      context,
    );
    expect(unpaid.title).toBe("Cotización");
    expect(unpaid.notice?.title).toBe("Esta es tu cotización");
  });
});

describe("toPdfText", () => {
  it("keeps Spanish text and prices", () => {
    expect(toPdfText("Álbum ×2 · –$450.00 “Niño”")).toBe(
      "Álbum ×2 · –$450.00 “Niño”",
    );
  });

  it("drops what the PDF fonts cannot draw without losing letters", () => {
    expect(toPdfText("Promo 🎉 de enero ✨")).toBe("Promo de enero");
    expect(toPdfText("−$5")).toBe("–$5");
    expect(toPdfText("José Dvořák")).toBe("José Dvorák");
    expect(toPdfText("uno\ndos")).toBe("uno\ndos");
  });
});
