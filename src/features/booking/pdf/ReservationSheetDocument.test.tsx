import { renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";

import type { ReservationSheet } from "./reservationSheet";
import { ReservationSheetDocument } from "./ReservationSheetDocument";

const sheet: ReservationSheet = {
  title: "Contrato",
  brand: { name: "Glitter Bar", logoUrl: null },
  folio: "ABCD",
  downloadedOn: "27 de diciembre de 2026",
  link: "https://brillipoint.com/reserva/abcd",
  notice: { text: "Aviso" },
  client: [{ label: "Nombre", value: "Ana López" }],
  dates: [],
  services: Array.from({ length: 60 }, (_, index) => ({
    name: `Servicio ${index} 🎉`,
    price: "$100",
    wasPrice: "$200",
    details: ["2 horas de servicio"],
  })),
  discounts: [{ label: "Expo", value: "–$500" }],
  extras: [],
  money: [{ label: "Total", value: "$100 MXN" }],
  moneyNotes: ["Nota"],
  transport: null,
  payments: [{ label: "Pago 1", value: "$100", detail: "Efectivo" }],
  notes: ["Promo"],
};

const countPages = (pdf: Buffer) =>
  pdf.toString("latin1").match(/\/Type \/Page\b/g)?.length ?? 0;

describe("ReservationSheetDocument", () => {
  it("renders a PDF that grows with what was sold", async () => {
    const long = await renderToBuffer(
      <ReservationSheetDocument sheet={sheet} logo={null} />,
    );
    const short = await renderToBuffer(
      <ReservationSheetDocument
        sheet={{ ...sheet, services: sheet.services.slice(0, 1) }}
        logo={null}
      />,
    );

    expect(long.subarray(0, 5).toString()).toBe("%PDF-");
    expect(countPages(short)).toBe(1);
    expect(countPages(long)).toBeGreaterThan(1);
  });
});
