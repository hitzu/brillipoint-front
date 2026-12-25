// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  ReservationTracker,
  setActiveReservationTracker,
} from "../tracking/reservationTracker";
import { ReservationFinanceSection } from "./ReservationFinanceSection";

const payment = {
  id: 1,
  contractId: 1,
  amount: 700,
  method: "transfer",
  receivedAt: "2026-10-30",
  note: null,
  reference: null,
} as any;

const renderSection = (
  contract: Record<string, unknown>,
  balanceDue?: number,
  payments: unknown[] = [payment]
) =>
  render(
    <ReservationFinanceSection
      contract={
        { total: 2000, subtotal: 2000, discountTotal: 0, ...contract } as any
      }
      payments={payments as any}
      paidAmount={700}
      balanceDue={balanceDue}
    />
  );

describe("ReservationFinanceSection", () => {
  it("preserves cents in the deposit, balance and payment history of a new sale", () => {
    renderSection({ origin: "quoter", total: 4000 }, 2999.5, [
      { ...payment, amount: 1000.5 },
    ]);
    expect(screen.getByText("–$1,000.50")).toBeTruthy();
    expect(screen.getByText("$2,999.50")).toBeTruthy();
    expect(screen.getByText("$1,000.50")).toBeTruthy();
  });

  it("shows the balance due on the event day with the included transport note", () => {
    renderSection({ transportStatus: "included" }, 1300);

    expect(screen.getByText("Saldo a pagar el día del evento")).toBeTruthy();
    expect(screen.getByText(/\$1,300/)).toBeTruthy();
    expect(
      screen.getByText("Traslado incluido sin costo adicional.")
    ).toBeTruthy();
  });

  it("flags the pending transport quote next to the balance", () => {
    renderSection({ transportStatus: "pending_quote" }, 1300);

    expect(screen.getByText(/\+ traslado por confirmar/)).toBeTruthy();
  });

  it("adds the quoted transport line and uses the server balance", () => {
    renderSection({ transportStatus: "quoted", transportAmount: 500 }, 1800);

    expect(screen.getByText("Traslado")).toBeTruthy();
    expect(screen.getByText(/\$1,800/)).toBeTruthy();
  });

  it("marks the contract as settled when nothing is left to pay", () => {
    renderSection({ transportStatus: "included" }, 0);

    expect(screen.getByText("✓ Pagado en su totalidad")).toBeTruthy();
  });

  it("keeps the payment history collapsed behind an accordion", () => {
    renderSection({ transportStatus: "included" }, 1300);

    expect(screen.getByText("Ver histórico de pagos")).toBeTruthy();
  });

  it("shows 'Ver comprobante' only on payments with a receipt, opening a new tab", () => {
    renderSection({ transportStatus: "included" }, 1300, [
      { ...payment, id: 1, reference: "folio-9", receiptUrl: "https://s/r.pdf" },
      { ...payment, id: 2, receivedAt: "2026-10-31" },
    ]);

    const links = screen.getAllByText("Ver comprobante");
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe("https://s/r.pdf");
    expect(links[0].getAttribute("target")).toBe("_blank");
    expect(screen.getByText(/Referencia: folio-9/)).toBeTruthy();
  });

  it("reports a receipt opening to the reservation tracker", () => {
    const trackAction = vi.fn();
    setActiveReservationTracker({ trackAction } as unknown as ReservationTracker);
    renderSection({ transportStatus: "included" }, 1300, [
      { ...payment, id: 1, receiptUrl: "https://s/r.pdf" },
    ]);

    fireEvent.click(screen.getByText("Ver comprobante"));

    expect(trackAction).toHaveBeenCalledWith("reservation_receipt_opened", undefined);
    setActiveReservationTracker(null);
  });
});
