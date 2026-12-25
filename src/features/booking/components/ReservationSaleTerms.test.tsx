// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  ReservationTracker,
  setActiveReservationTracker,
} from "../tracking/reservationTracker";
import { ReservationSaleTerms } from "./ReservationSaleTerms";

describe("ReservationSaleTerms", () => {
  it("numbers the rules and reports how far they were read", () => {
    const setTermsProgress = vi.fn();
    setActiveReservationTracker({
      setTermsProgress,
    } as unknown as ReservationTracker);

    render(
      <ReservationSaleTerms
        rules={[
          {
            number: 1,
            title: "Espacio",
            content: "Dos metros",
            example: null,
            summary: "Deja lugar",
          },
        ]}
      />,
    );

    expect(screen.getByRole("listitem").textContent).toBe(
      "1. EspacioDos metrosEn pocas palabras: Deja lugar",
    );
    expect(setTermsProgress).toHaveBeenLastCalledWith({
      maxScrollPct: 100,
      reachedEnd: true,
      wordCount: 5,
    });
    setActiveReservationTracker(null);
  });
});
