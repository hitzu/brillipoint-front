// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ReservationPreviewNotice } from "./ReservationPreviewNotice";

afterEach(cleanup);

describe("ReservationPreviewNotice", () => {
  it("says it is a quote, what holds the date and until when it is valid", () => {
    render(<ReservationPreviewNotice validUntil="2026-11-06" expired={false} />);

    expect(screen.getByRole("status").textContent).toBe(
      "Esta es tu cotizaciónTu fecha no está apartada hasta que reserves con tu anticipo. Vigente hasta el 6 de noviembre de 2026.",
    );
  });

  it("leaves out an unknown validity", () => {
    render(<ReservationPreviewNotice validUntil={null} expired={false} />);

    expect(screen.getByRole("status").textContent).toBe(
      "Esta es tu cotizaciónTu fecha no está apartada hasta que reserves con tu anticipo.",
    );
  });

  it("says an expired quote is no longer valid", () => {
    render(<ReservationPreviewNotice validUntil="2026-11-06" expired />);

    const { textContent } = screen.getByRole("status");
    expect(textContent).toContain(
      "Esta cotización ha vencido. Contáctanos para consultar la disponibilidad de tu fecha.",
    );
    expect(textContent).not.toContain("Vigente");
  });
});
