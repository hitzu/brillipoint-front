// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getContractByToken } from "../../../api/services/contractService";
import { getPublicNotes } from "../../../api/services/notesService";
import { getPublicQuote } from "../../../api/services/quoterService";
import {
  getPublicBrandTerms,
  getTerms,
} from "../../../api/services/termsService";
import { downloadReservationSheet } from "../pdf/downloadReservationSheet";
import ReservationPublicPage from "./ReservationPublicPage";

vi.mock("next/router", () => ({
  useRouter: () => ({ query: {}, reload: vi.fn() }),
}));
vi.mock("next/head", () => ({ default: () => null }));
vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));
vi.mock("../../../api/services/contractService", () => ({
  getContractByToken: vi.fn(),
}));
vi.mock("../../../api/services/notesService", () => ({
  getPublicNotes: vi.fn(),
}));
vi.mock("../../../api/services/quoterService", () => ({
  getPublicQuote: vi.fn(),
}));
vi.mock("../../../api/services/termsService", () => ({
  getPublicBrandTerms: vi.fn(),
  getPublicTerms: vi.fn(),
  getTerms: vi.fn(),
}));
vi.mock("../pdf/downloadReservationSheet", () => ({
  downloadReservationSheet: vi.fn(),
}));
vi.mock("../tracking/reservationTracker", () => ({
  RESERVATION_ACTIONS: {},
  ReservationTracker: class {
    start() {}
    stop() {}
    selectSection() {}
    pageHidden() {}
    pageVisible() {}
  },
  countWords: () => 0,
  daysUntil: () => 0,
  getVisitorId: () => "visitor",
  readEntryType: () => "direct",
  reportTermsProgress: vi.fn(),
  setActiveReservationTracker: vi.fn(),
  trackReservationAction: vi.fn(),
}));
vi.mock("../components/TrackedBlock", () => ({
  TrackedBlock: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const failure = (status: number) => ({ response: { status } });

const detail = (status = "confirmed") => ({
  contract: {
    id: 9,
    token: "abc",
    clientName: "Ana López",
    clientPhone: "5512345678",
    status,
    subtotal: 4150,
    discountTotal: 0,
    total: 4150,
    createdAt: "2026-12-23T10:00:00.000Z",
  },
  packages: [],
  extras: [],
  payments: [
    {
      id: 1,
      amount: 1000,
      method: "cash",
      receivedAt: "2026-12-23T10:00:00.000Z",
    },
  ],
  paidAmount: status === "cancelled" ? 0 : 1000,
  balanceDue: status === "cancelled" ? 4150 : 3150,
  bookings: [],
  sale: {
    brand: { name: "Glitter Bar", logoUrl: null },
    items: [
      {
        name: "Photobooth",
        quantity: 1,
        unitPrice: 4150,
        giftUnits: 0,
        promotional: false,
        discounts: [],
        discountAmounts: [],
        initial: 4150,
        gift: 0,
        total: 4150,
        components: [
          { name: null, quantity: null, text: "2 horas de servicio" },
        ],
      },
    ],
    discounts: [],
    discountAmounts: [],
    rules: [
      {
        number: 1,
        title: "Espacio",
        content: "Dos por dos metros",
        example: null,
        summary: null,
      },
    ],
  },
});

const renderPage = () => render(<ReservationPublicPage token="abc" />);

beforeEach(() => {
  vi.mocked(getPublicNotes).mockResolvedValue([]);
  vi.mocked(getTerms).mockResolvedValue([]);
  vi.mocked(getPublicBrandTerms).mockResolvedValue([]);
  window.scrollTo = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ReservationPublicPage", () => {
  it("shows the quote while no contract exists", async () => {
    vi.mocked(getContractByToken).mockRejectedValue(failure(404));
    vi.mocked(getPublicQuote).mockResolvedValue({
      status: "cancelled",
      brand: { name: "Glitter Bar", logoUrl: null },
    });

    renderPage();

    expect(
      await screen.findByText("Esta cotización ya no está disponible"),
    ).toBeTruthy();
    expect(getPublicQuote).toHaveBeenCalledWith("abc");
  });

  it("never shows the quote when the contract lookup fails", async () => {
    vi.mocked(getContractByToken).mockRejectedValue(failure(500));

    renderPage();

    expect(
      await screen.findByText("No pudimos cargar tu reserva"),
    ).toBeTruthy();
    expect(getPublicQuote).not.toHaveBeenCalled();
  });

  it("shows what was sold, by the issuing brand, without quote notices", async () => {
    vi.mocked(getContractByToken).mockResolvedValue(detail() as never);

    renderPage();

    expect(await screen.findByText("Photobooth")).toBeTruthy();
    expect(screen.getByText("2 horas de servicio")).toBeTruthy();
    expect(screen.getByText("Glitter Bar")).toBeTruthy();
    expect(screen.queryByAltText("Brillipoint")).toBeNull();
    expect(screen.queryByText(/cotización/i)).toBeNull();
  });

  it("uses the rules in force as the terms of a new contract", async () => {
    vi.mocked(getContractByToken).mockResolvedValue(detail() as never);

    renderPage();
    await screen.findByText("Photobooth");
    fireEvent.click(screen.getAllByRole("button", { name: "Términos" })[0]);

    expect(screen.getByText("Dos por dos metros")).toBeTruthy();
    expect(getTerms).not.toHaveBeenCalled();
    expect(getPublicBrandTerms).not.toHaveBeenCalled();
  });

  it("opens the tattoos of a quoter contract with the masked contact, and keeps preparation hidden", async () => {
    const { sale, ...contractDetail } = detail();
    vi.mocked(getContractByToken).mockResolvedValue({
      ...contractDetail,
      contract: {
        ...contractDetail.contract,
        clientPhone: "******5678",
        clientEmail: "an*@example.com",
      },
      sale: { ...sale, items: [{ ...sale.items[0], name: "Tatuajes temporales" }] },
    } as never);

    renderPage();
    await screen.findByText("Tatuajes temporales");
    expect(screen.queryByRole("button", { name: /Preparación/ })).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: "Tatuajes" })[0]);

    expect(screen.getByLabelText("Celular o correo del contrato")).toBeTruthy();
    expect(screen.getByText(/5678/)).toBeTruthy();
    expect(screen.getByText(/an\*@example\.com/)).toBeTruthy();
  });

  it("has no tattoos tab when the quoter contract sold none", async () => {
    vi.mocked(getContractByToken).mockResolvedValue(detail() as never);

    renderPage();
    await screen.findByText("Photobooth");

    expect(screen.queryByRole("button", { name: "Tatuajes" })).toBeNull();
  });

  it("says a cancelled contract holds no date and counts no money", async () => {
    vi.mocked(getContractByToken).mockResolvedValue(
      detail("cancelled") as never,
    );

    renderPage();

    expect(
      await screen.findByText(
        "Este contrato está cancelado. Tu fecha ya no está reservada.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Pagos cancelados")).toBeTruthy();
    expect(screen.queryByText("Pagos recibidos")).toBeNull();
    expect(screen.queryByText("Saldo a pagar el día del evento")).toBeNull();
  });

  it("reads the same before and after the quote becomes a contract", async () => {
    const { sale, ...contractDetail } = detail();
    const offer = {
      items: [{ ...sale.items[0], total: 4000, discountAmounts: [150] }],
      discounts: [{ type: "amount" as const, value: 100, label: "Expo" }],
      discountAmounts: [100],
      rules: sale.rules,
    };
    const sections = () =>
      Object.fromEntries(
        screen.getAllByRole("heading", { level: 2 }).map((heading) => [
          heading.textContent,
          heading.closest("section")?.textContent,
        ]),
      );

    vi.mocked(getContractByToken).mockRejectedValue(failure(404));
    vi.mocked(getPublicQuote).mockResolvedValue({
      ...offer,
      status: "active",
      expired: false,
      validUntil: "2027-01-15",
      brand: sale.brand,
      customerName: "Ana López",
      eventDate: "2027-02-14",
      startTime: "16:00",
      endTime: "18:00",
      initial: 4150,
      savings: 250,
      total: 3900,
      transportStatus: "pending_quote",
      transportAmount: null,
    });
    renderPage();
    await screen.findByText("Photobooth");
    const quote = sections();
    cleanup();

    vi.mocked(getContractByToken).mockResolvedValue({
      ...contractDetail,
      contract: {
        ...contractDetail.contract,
        origin: "quoter",
        discountTotal: 250,
        total: 3900,
      },
      bookings: [
        {
          id: 1,
          status: "confirmed",
          purpose: "event",
          eventDate: "2027-02-14",
          serviceStartsAt: "2027-02-14T22:00:00.000Z",
          serviceEndsAt: "2027-02-15T00:00:00.000Z",
          title: null,
          venueName: null,
        },
      ],
      sale: { ...offer, brand: sale.brand },
    } as never);
    renderPage();
    await screen.findByText("Photobooth");
    const contract = sections();

    const { "Esta es tu cotización": notice, ...shared } = quote;
    expect(notice).toBeTruthy();
    expect(Object.keys(shared)).toEqual(Object.keys(contract));
    expect(shared.Servicios).toBe(contract.Servicios);
    const event = "Evento Principaldomingo 14 de febrero de 2027, 16:00 a 18:00";
    const money = "Subtotal$4,150Descuentos–$250Total$3,900 MXN";
    for (const page of [shared, contract]) {
      expect(page["Fechas de los eventos"]).toContain(event);
      expect(page["Total y pagos"]).toContain(money);
      expect(page["Datos del cliente"]).toContain("FolioABC");
    }
  });

  it("opens the contract when the quote became one with the page open", async () => {
    const { sale } = detail();
    vi.mocked(getContractByToken).mockRejectedValueOnce(failure(404));
    vi.mocked(getPublicQuote).mockResolvedValueOnce({
      ...sale,
      status: "active",
      expired: false,
      validUntil: "2027-01-15",
      customerName: "Ana López",
      eventDate: null,
      startTime: null,
      endTime: null,
      initial: 4150,
      savings: 0,
      total: 4150,
    } as never);
    renderPage();
    const button = await screen.findByRole("button", { name: "Descargar PDF" });
    vi.mocked(getPublicQuote).mockRejectedValueOnce(failure(404));
    vi.mocked(getContractByToken).mockResolvedValueOnce(detail() as never);
    fireEvent.click(button);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Tu reserva" }),
    ).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(downloadReservationSheet).not.toHaveBeenCalled();
  });

  it("calls an unpaid contract of the previous system a quote", async () => {
    const { sale, ...legacy } = detail();
    vi.mocked(getContractByToken).mockResolvedValue({
      ...legacy,
      payments: [],
      paidAmount: 0,
    } as never);

    renderPage();

    expect(await screen.findByText("Esta es tu cotización")).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 1, name: "Tu cotización" }),
    ).toBeTruthy();
    expect(screen.getByAltText("Brillipoint")).toBeTruthy();
  });

  it("keeps a paid contract of the previous system as a reservation", async () => {
    const { sale, ...legacy } = detail();
    vi.mocked(getContractByToken).mockResolvedValue({
      ...legacy,
      bookings: [
        {
          id: 1,
          purpose: "event",
          eventDate: "2027-02-14",
          serviceStartsAt: "2027-02-14T22:00:00.000Z",
          serviceEndsAt: "2027-02-15T00:00:00.000Z",
        },
      ],
    } as never);

    renderPage();

    expect(
      await screen.findByRole("heading", { level: 1, name: "Tu reserva" }),
    ).toBeTruthy();
    expect(screen.queryByText("Esta es tu cotización")).toBeNull();
    expect(screen.queryByText(/16:00/)).toBeNull();
    expect(screen.getByText("Servicios")).toBeTruthy();
  });

  it("does not call it a reservation while it loads", () => {
    vi.mocked(getContractByToken).mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(screen.queryByText("Tu reserva")).toBeNull();
  });

  it("downloads the payments and balance of that moment", async () => {
    vi.mocked(getContractByToken).mockResolvedValueOnce(detail() as never);
    renderPage();
    const button = await screen.findByRole("button", { name: "Descargar PDF" });
    const paid = detail();
    paid.payments.push({
      id: 2,
      amount: 3150,
      method: "cash",
      receivedAt: "2026-12-26T10:00:00.000Z",
    });
    vi.mocked(getContractByToken).mockResolvedValueOnce({
      ...paid,
      paidAmount: 4150,
      balanceDue: 0,
    } as never);
    fireEvent.click(button);

    await vi.waitFor(() =>
      expect(downloadReservationSheet).toHaveBeenCalledTimes(1),
    );
    const [sheet] = vi.mocked(downloadReservationSheet).mock.calls[0];
    expect(sheet.title).toBe("Contrato");
    expect(sheet.payments).toHaveLength(2);
    expect(sheet.money.at(-1)?.value).toBe("Pagado en su totalidad");
    expect(await screen.findByText("✓ Pagado en su totalidad")).toBeTruthy();
  });
});
