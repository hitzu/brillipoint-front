// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { AxiosError, AxiosHeaders } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as contracts from "../api/services/contractService";
import * as payments from "../api/services/paymentService";
import ContractsListPage from "../pages/contracts";

vi.mock("../api/services/contractService");
vi.mock("../api/services/paymentService");
vi.mock("@layout/index", () => ({ default: () => null }));
vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../features/contracts", async () => ({
  CreateNoteModal: () => null,
  PrepProfileModal: () => null,
  PaymentsModal: (
    await import("../features/contracts/components/PaymentsModal")
  ).PaymentsModal,
  ScheduleBookingModal: () => null,
}));

const contract = (over: object) => ({
  id: 7,
  sku: "C-7",
  clientName: "Ana",
  clientPhone: "55",
  token: "tok-7",
  status: "confirmed",
  origin: "quoter",
  ...over,
});

const listed = (...rows: object[]) =>
  vi.mocked(contracts.getContracts).mockResolvedValueOnce(rows as never);

const button = (name: string) => screen.queryByRole("button", { name });

beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

describe("contract list actions", () => {
  it.each([
    ["active", null, true],
    ["confirmed", null, true],
    ["confirmed", "tok-event", false],
    ["cancelled", null, false],
    ["finalized", null, false],
  ] as const)(
    "offers creating the event for a %s contract with event %s: %s",
    async (status, eventToken, offered) => {
      listed(contract({ status, eventToken }));
      render(<ContractsListPage />);
      await screen.findByText("Ana");
      expect(
        screen
          .queryByRole("link", { name: "Crear evento del contrato" })
          ?.getAttribute("href") ?? null,
      ).toBe(offered ? "/event-add?contractId=7" : null);
    },
  );

  it.each([
    ["quoter", "cancelled", true],
    ["legacy", "cancelled", false],
    ["quoter", "confirmed", false],
  ] as const)(
    "shows payments for a %s %s contract",
    async (origin, status, readOnly) => {
      const row = contract({ origin, status });
      listed(row);
      vi.mocked(contracts.getContractById).mockResolvedValue({
        contract: row,
        balanceDue: 2999.5,
      } as never);
      vi.mocked(payments.getPayments).mockResolvedValue([
        {
          id: 1,
          contractId: 7,
          method: "cash",
          amount: 100,
          receivedAt: "2030-01-01T10:00:00.000Z",
          note: null,
          reference: null,
          receiptUrl: "/receipt.pdf",
        },
      ]);
      render(<ContractsListPage />);
      await screen.findByText("Ana");
      fireEvent.click(screen.getByLabelText("Pagos del contrato"));
      const modal = within(await screen.findByRole("dialog"));
      expect(await modal.findByText("Ver comprobante")).toBeTruthy();
      expect(!!modal.queryByText("Pago cancelado")).toBe(readOnly);
      expect(!!modal.queryByText("Agregar pago")).toBe(!readOnly);
      if (!readOnly) {
        const balance = origin === "quoter" ? "$2,999.50" : "$3,000";
        expect(await modal.findByText(balance)).toBeTruthy();
      }
      for (const name of ["Editar", "Eliminar"]) {
        expect(modal.getByRole("button", { name }).matches(":disabled")).toBe(
          readOnly
        );
      }
    }
  );

  it("cancels a new contract only after warning about date and payments", async () => {
    listed(contract({}));
    listed(contract({ status: "cancelled" }));
    render(<ContractsListPage />);
    await screen.findByText("Ana");
    expect(button("Eliminar contrato")).toBeNull();

    fireEvent.click(button("Cancelar contrato")!);
    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("La fecha quedará libre");
    expect(dialog.textContent).toContain("los pagos quedarán cancelados");
    expect(contracts.cancelContract).not.toHaveBeenCalled();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Sí, cancelar contrato" })
    );

    expect(await screen.findByText("Cancelado")).toBeTruthy();
    expect(contracts.cancelContract).toHaveBeenCalledWith(7);
  });

  it("reopens a cancelled contract", async () => {
    listed(contract({ status: "cancelled" }));
    listed(contract({}));
    render(<ContractsListPage />);
    await screen.findByText("Cancelado");
    expect(button("Cancelar contrato")).toBeNull();
    expect(button("Eliminar contrato")).toBeNull();

    fireEvent.click(button("Reabrir contrato")!);

    await screen.findByRole("button", { name: "Cancelar contrato" });
    expect(contracts.reopenContract).toHaveBeenCalledWith(7);
    expect(screen.queryByText("Cancelado")).toBeNull();
  });

  it("says why a contract could not be reopened", async () => {
    listed(contract({ status: "cancelled" }));
    vi.mocked(contracts.reopenContract).mockRejectedValue(
      new AxiosError("Request failed", "409", undefined, undefined, {
        status: 409,
        statusText: "Conflict",
        headers: {},
        config: { headers: new AxiosHeaders() },
        data: {},
      })
    );
    render(<ContractsListPage />);
    await screen.findByText("Cancelado");

    fireEvent.click(button("Reabrir contrato")!);

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Ya existe una reserva que se cruza con este horario."
    );
    expect(screen.getByText("Cancelado")).toBeTruthy();
  });

  it("keeps delete for contracts of the old system", async () => {
    listed(contract({ origin: "legacy" }));
    render(<ContractsListPage />);
    await screen.findByText("Ana");

    expect(
      screen.getByRole("link", { name: "Eliminar contrato" })
    ).toBeTruthy();
    expect(button("Cancelar contrato")).toBeNull();
  });
});
