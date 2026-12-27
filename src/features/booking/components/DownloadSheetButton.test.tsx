// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { downloadReservationSheet } from "../pdf/downloadReservationSheet";
import type { ReservationSheet } from "../pdf/reservationSheet";
import { DownloadSheetButton } from "./DownloadSheetButton";

vi.mock("../pdf/downloadReservationSheet", () => ({
  downloadReservationSheet: vi.fn(),
}));

const sheet = { title: "Contrato", folio: "ABCD" } as ReservationSheet;
const button = () => screen.getByRole("button") as HTMLButtonElement;

beforeEach(() => {
  vi.mocked(downloadReservationSheet).mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("DownloadSheetButton", () => {
  it("asks for the sheet on every download and blocks a second tap", async () => {
    let resolve: (value: ReservationSheet) => void = () => {};
    const getSheet = vi.fn(
      () => new Promise<ReservationSheet>((done) => (resolve = done)),
    );
    render(<DownloadSheetButton getSheet={getSheet} />);
    expect(getSheet).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Descargar PDF" }));
    expect(button().disabled).toBe(true);
    fireEvent.click(button());
    resolve(sheet);

    await screen.findByRole("button", { name: "Descargar PDF" });
    expect(getSheet).toHaveBeenCalledTimes(1);
    expect(downloadReservationSheet).toHaveBeenCalledWith(sheet);
  });

  it("downloads nothing when there is no longer a sheet", async () => {
    render(<DownloadSheetButton getSheet={async () => null} />);
    fireEvent.click(button());

    await screen.findByRole("button", { name: "Descargar PDF" });
    expect(downloadReservationSheet).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says it failed and lets the customer try again", async () => {
    vi.mocked(downloadReservationSheet).mockRejectedValueOnce(new Error("x"));
    render(<DownloadSheetButton getSheet={async () => sheet} />);
    fireEvent.click(button());

    expect((await screen.findByRole("alert")).textContent).toBe(
      "No pudimos generar el PDF. Intenta de nuevo.",
    );
    fireEvent.click(button());
    await screen.findByRole("button", { name: "Descargar PDF" });
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
