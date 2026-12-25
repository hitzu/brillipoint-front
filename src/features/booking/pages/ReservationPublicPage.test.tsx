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
});
