// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as quoter from "../../../api/services/quoterService";
import { downloadReservationSheet } from "../../booking/pdf/downloadReservationSheet";
import type { PublicQuote, PublicQuoteOffer } from "../types";
import { QuotePublicPage } from "./QuotePublicPage";

vi.mock("../../../api/services/quoterService");
vi.mock("../../booking/pdf/downloadReservationSheet", () => ({
  downloadReservationSheet: vi.fn(),
}));

const brand = { name: "Brillipoint", logoUrl: null };
const offer = (patch: Partial<PublicQuoteOffer> = {}): PublicQuoteOffer => ({
  status: "active",
  expired: false,
  validUntil: "2027-01-15",
  brand,
  customerName: "Ana",
  eventDate: "2027-02-14",
  startTime: "16:00",
  endTime: "18:00",
  items: [
    {
      name: "Photobooth",
      quantity: 2,
      unitPrice: 1500,
      giftUnits: 1,
      promotional: false,
      discounts: [{ type: "amount", value: 100, label: "Promo enero" }],
      discountAmounts: [100],
      initial: 3000,
      gift: 1500,
      total: 1400,
      components: [
        { name: "Álbum", quantity: 1, text: null },
        { name: null, quantity: null, text: "2 horas" },
      ],
    },
  ],
  discounts: [{ type: "percent", value: 10 }],
  discountAmounts: [140],
  initial: 3000,
  savings: 1740,
  total: 1260,
  transportStatus: "pending_quote",
  transportAmount: null,
  rules: [
    {
      number: 1,
      title: "Entrega a adultos",
      content: "Solo se entrega a personas adultas.",
      example: null,
      summary: null,
    },
  ],
  ...patch,
});

const open = async (quote: PublicQuote) => {
  vi.mocked(quoter.getPublicQuote).mockResolvedValue(quote);
  const view = render(<QuotePublicPage token="abc" />);
  await screen.findByRole("link", { name: "Escríbenos por WhatsApp" });
  return view.container.textContent as string;
};

const EXPIRED =
  "Esta cotización ha vencido. Contáctanos para consultar la disponibilidad de tu fecha.";

const scrollTo = vi.fn();
const openTab = (name: string) =>
  fireEvent.click(screen.getAllByRole("button", { name })[0]);

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("scrollTo", scrollTo);
});

describe("QuotePublicPage", () => {
  it("opens on the breakdown and says the date is not held", async () => {
    const text = await open(offer());

    expect(quoter.getPublicQuote).toHaveBeenCalledWith("abc");
    for (const shown of [
      "Ana",
      "14 de febrero de 2027",
      "16:00 a 18:00",
      "Esta es tu cotización",
      "Tu fecha no está apartada hasta que reserves con tu anticipo. Vigente hasta el 15 de enero de 2027.",
      "Photobooth",
      "2 × $1,500.00",
      "1 de cortesía",
      "Promo enero",
      "1 Álbum",
      "2 horas",
      "Descuento 10%",
      "Subtotal$3,000",
      "Descuentos–$1,740",
      "Total$1,260 MXN",
      "Traslado por confirmar según la ubicación de tu evento",
    ])
      expect(text).toContain(shown);
    expect(text).not.toContain(EXPIRED);
    expect(text).not.toContain("Entrega a adultos");
    expect(screen.queryByRole("heading", { name: "Traslado" })).toBeNull();
  });

  it.each([
    ["included", null, "Traslado incluido sin costo adicional."],
    [
      "quoted",
      850,
      "Traslado aproximado: $850 MXN. No está incluido en el total.",
    ],
  ] as const)(
    "shows the %s transport in its own section, outside the total",
    async (transportStatus, transportAmount, shown) => {
      const text = await open(offer({ transportStatus, transportAmount }));

      const heading = screen.getByRole("heading", { name: "Traslado" });
      expect(heading.closest("section")?.textContent).toBe(`Traslado${shown}`);
      expect(text).toContain("Total$1,260 MXN");
      expect(text).not.toContain("Traslado por confirmar");
    }
  );

  it("offers the same contact block as the contract, about the quote", async () => {
    const text = await open(offer());

    const href = screen
      .getByRole("link", { name: "Escríbenos por WhatsApp" })
      .getAttribute("href") as string;
    expect(href).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
    expect(new URL(href).searchParams.get("text")).toBe(
      "Hola, tengo una duda sobre mi cotización a nombre de Ana."
    );
    expect(text).toContain("¿Tienes dudas sobre tu cotización?");
    expect(text).toContain("Gracias por cotizar con Brillipoint");
    expect(text).not.toContain("reserva");
    expect(screen.getByRole("link", { name: "Instagram" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Facebook" })).toBeTruthy();
  });

  it("says it is a quote on every tab, next to the brand", async () => {
    await open(offer());
    const title = () =>
      screen.getByRole("heading", { level: 1, name: "Tu cotización" });

    expect(title().parentElement?.textContent).toBe("BrillipointTu cotización");
    openTab("Términos");
    expect(title()).toBeTruthy();
  });

  it("keeps the title next to the brand logo", async () => {
    await open(offer({ brand: { name: "Brillipoint", logoUrl: "/logo.png" } }));

    expect(screen.getByRole("img", { name: "Brillipoint" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 1, name: "Tu cotización" })
    ).toBeTruthy();
  });

  it("keeps an expired offer visible without promising it", async () => {
    const text = await open(offer({ expired: true }));

    expect(text).toContain(EXPIRED);
    expect(text).toContain("$1,260 MXN");
    expect(text).not.toContain("Vigente hasta");
    expect(text).not.toContain("hasta que reserves");

    openTab("Términos");
    expect(screen.getByText("Solo se entrega a personas adultas.")).toBeTruthy();
  });

  it("shows the terms in their own tab, from the top", async () => {
    const { rules } = offer();
    await open(
      offer({
        rules: [
          ...rules,
          {
            number: 2,
            title: "Espacio",
            content: "Dos metros libres.",
            example: "Junto a la pared.",
            summary: "Deja lugar.",
          },
        ],
      })
    );

    openTab("Términos");

    const terms = screen.getAllByRole("listitem");
    expect(terms.map((term) => term.textContent)).toEqual([
      "1. Entrega a adultosSolo se entrega a personas adultas.",
      "2. EspacioDos metros libres.Ejemplo: Junto a la pared.En pocas palabras: Deja lugar.",
    ]);
    expect(document.body.textContent).not.toContain("$1,260 MXN");
    expect(screen.getByText("Brillipoint")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Escríbenos por WhatsApp" })
    ).toBeTruthy();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });

    openTab("Resumen");
    expect(document.body.textContent).toContain("$1,260 MXN");
    expect(screen.queryByText("Dos metros libres.")).toBeNull();
  });

  it("says when no terms apply", async () => {
    await open(offer({ rules: [] }));

    openTab("Términos");

    expect(screen.getByText("No hay términos y condiciones que mostrar.")).toBeTruthy();
  });

  it("leaves out the date section without a date, and the schedule without hours", async () => {
    const text = await open(offer({ startTime: null, endTime: null }));
    expect(text).toContain("14 de febrero de 2027");
    expect(text).not.toContain("16:00");

    cleanup();
    expect(await open(offer({ eventDate: null }))).not.toContain(
      "Fechas de los eventos"
    );
  });

  it("shows no email or phone fields", async () => {
    const text = await open(offer());

    expect(text).not.toContain("Email");
    expect(text).not.toContain("Teléfono");
  });

  it("shows no prices once cancelled", async () => {
    const text = await open({ status: "cancelled", brand });

    expect(text).toContain("Esta cotización ya no está disponible");
    expect(text).not.toContain("$");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each([404, 400])("says when the link does not exist (%i)", async (status) => {
    vi.mocked(quoter.getPublicQuote).mockRejectedValue({
      response: { status },
    });
    render(<QuotePublicPage token="nope" />);

    await screen.findByText("No encontramos esta cotización.");
  });

  it("downloads the quote as it is now, and only from its summary", async () => {
    await open(offer());
    vi.mocked(quoter.getPublicQuote).mockResolvedValue(offer({ total: 1000 }));
    fireEvent.click(screen.getByRole("button", { name: "Descargar PDF" }));

    await vi.waitFor(() =>
      expect(downloadReservationSheet).toHaveBeenCalledTimes(1),
    );
    const [sheet] = vi.mocked(downloadReservationSheet).mock.calls[0];
    expect(sheet.title).toBe("Cotización");
    expect(sheet.link).toBe(`${window.location.origin}/reserva/abc`);
    expect(sheet.money.at(-1)?.value).toBe("$1,000 MXN");

    openTab("Términos");
    expect(screen.queryByRole("button", { name: "Descargar PDF" })).toBeNull();
  });

  it("offers no PDF once the quote is cancelled", async () => {
    await open(offer());
    vi.mocked(quoter.getPublicQuote).mockResolvedValue({
      status: "cancelled",
      brand,
    });
    fireEvent.click(screen.getByRole("button", { name: "Descargar PDF" }));

    await screen.findByText("Esta cotización ya no está disponible");
    expect(screen.queryByRole("button", { name: "Descargar PDF" })).toBeNull();
    expect(downloadReservationSheet).not.toHaveBeenCalled();
  });
});
