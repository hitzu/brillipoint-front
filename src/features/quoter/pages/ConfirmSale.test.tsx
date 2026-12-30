// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { AxiosError } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as brands from "../../../api/services/brandService";
import * as catalog from "../../../api/services/catalogService";
import * as contracts from "../../../api/services/contractService";
import * as quoter from "../../../api/services/quoterService";
import * as users from "../../../api/services/usersService";
import Login from "../../../pages/login";
import type { SavedQuote } from "../types";
import { CotizadorPage } from "./CotizadorPage";

vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("@layout/NonLayout", () => ({ default: () => null }));
vi.mock("next/router", () => ({ useRouter: () => ({}) }));
vi.mock("../../../api/services/brandService");
vi.mock("../../../api/services/catalogService");
vi.mock("../../../api/services/contractService");
vi.mock("../../../api/services/quoterService");
vi.mock("../../../api/services/usersService");

const saved = (patch: Partial<SavedQuote> = {}): SavedQuote => ({
  id: 9,
  token: "3f0c6f0e-token",
  brandId: 1,
  brand: { name: "Brillipoint", logoUrl: null },
  customerName: "Ana",
  customerPhone: "5512345678",
  customerEmail: null,
  eventDate: "2027-02-14",
  startTime: null,
  endTime: null,
  validUntil: "2027-01-15",
  status: "active",
  expired: false,
  leadSource: null,
  lastFollowUp: null,
  followUps: [],
  contractId: null,
  total: 1700,
  discounts: [],
  discountAmounts: [],
  initial: 1700,
  savings: 0,
  transportStatus: "pending_quote",
  transportAmount: null,
  items: [],
  ...patch,
});

const rejection = (status: number, data: object) =>
  new AxiosError("rejected", String(status), undefined, undefined, {
    status,
    data,
  } as never);

const open = async (quote = saved()) => {
  vi.mocked(quoter.getQuote).mockResolvedValue(quote);
  render(<CotizadorPage quoteId={quote.id} />);
  await screen.findByRole("region", { name: "Vigencia y enlace" });
};

const form = () => screen.getByRole("region", { name: "Confirmar contrato" });
const field = (label: string) => within(form()).queryByLabelText(label);
const type = (label: string, value: string) =>
  fireEvent.change(within(form()).getByLabelText(label), {
    target: { value },
  });
const button = (name: string) =>
  within(form()).getByRole("button", { name }) as HTMLButtonElement;
const confirmButton = () => button("Confirmar y registrar anticipo");

const fill = async () => {
  await within(form()).findByRole("option", { name: "Sam" });
  type("Hora de inicio", "16:00");
  type("Hora de término", "20:00");
  type("Vendedor", "3");
  type("Anticipo", "500");
  type("Forma de pago", "transfer");
};

const sent = () => vi.mocked(contracts.confirmContract).mock.calls;

beforeEach(() => {
  vi.resetAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.mocked(catalog.getCatalogProducts).mockResolvedValue([]);
  vi.mocked(catalog.getCatalogServices).mockResolvedValue([]);
  vi.mocked(brands.getBrands).mockResolvedValue([
    { id: 1, name: "Brillipoint" },
  ] as never);
  vi.mocked(quoter.getQuotePromotions).mockResolvedValue([]);
  vi.mocked(quoter.getQuoteTemplates).mockResolvedValue([]);
  vi.mocked(users.getUsers).mockResolvedValue([
    { id: 3, name: "Sam" },
  ] as never);
});

afterEach(cleanup);

describe("confirming a saved quote", () => {
  it("warns above the total without blocking a negotiated deposit", async () => {
    vi.mocked(contracts.confirmContract).mockResolvedValue({ id: 40 } as never);
    await open();
    await fill();
    type("Anticipo", "1700");
    expect(screen.queryByText(/El anticipo supera el total/)).toBeNull();
    type("Anticipo", "1700.01");
    expect(screen.getByText(/El anticipo supera el total/)).toBeTruthy();
    fireEvent.click(confirmButton());
    await screen.findByRole("link", { name: "Ver reserva del cliente" });
    expect(sent()[0][0].deposit.amount).toBe(1700.01);
  });

  it("accepts a cent while the amount is still focused", async () => {
    vi.mocked(contracts.confirmContract).mockResolvedValue({ id: 40 } as never);
    await open();
    await fill();
    const input = field("Anticipo") as HTMLInputElement;
    input.focus();
    type("Anticipo", "0.01");
    expect(input.validity.stepMismatch).toBe(false);
    fireEvent.click(confirmButton());
    await screen.findByRole("link", { name: "Ver reserva del cliente" });
    expect(sent()[0][0].deposit.amount).toBe(0.01);
  });

  it("explains a 401 at login and keeps the same attempt after signing in", async () => {
    vi.mocked(contracts.confirmContract)
      .mockRejectedValueOnce(rejection(401, {}))
      .mockResolvedValueOnce({ id: 40 } as never);
    await open();
    await fill();
    fireEvent.click(confirmButton());
    await screen.findByText(/Tu sesión venció/);
    cleanup();
    render(<Login />);
    expect(await screen.findByText(/Tu sesión venció/)).toBeTruthy();
    expect(window.sessionStorage.length).toBe(0);
    cleanup();
    await open();
    fireEvent.click(button("Comprobar y reintentar"));
    await screen.findByRole("link", { name: "Ver reserva del cliente" });
    expect(sent()[1][0]).toEqual(sent()[0][0]);
  });

  it("asks only for what is missing and turns the quote into a contract", async () => {
    vi.mocked(contracts.confirmContract).mockResolvedValue({ id: 40 } as never);
    await open();

    expect(field("Nombre")).toBeNull();
    expect(field("Teléfono")).toBeNull();
    expect(field("Fecha del evento")).toBeNull();
    expect(form().textContent).toContain(
      "Se vende la cotización guardada: $1,700.00."
    );
    expect(confirmButton().disabled).toBe(true);
    await fill();
    fireEvent.click(confirmButton());

    const link = await screen.findByRole("link", {
      name: "Ver reserva del cliente",
    });
    expect(link.getAttribute("href")).toBe("/reserva/3f0c6f0e-token");
    expect(sent()[0][0]).toEqual({
      confirmationKey: expect.stringMatching(/^[0-9a-f-]{36}$/),
      userId: 3,
      quoteId: 9,
      startTime: "16:00",
      endTime: "20:00",
      deposit: { amount: 500, method: "transfer" },
    });
    expect(
      screen.queryByRole("button", { name: "Cancelar cotización" })
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Guardar cambios" })
    ).toBeNull();
    expect(window.localStorage.length).toBe(0);
    expect(screen.getByRole("status").textContent).toContain(
      "Contrato #40 confirmado."
    );
    expect(document.querySelector("fieldset")?.matches(":disabled")).toBe(true);
  });

  it("accepts a phone or an email, but never neither", async () => {
    vi.mocked(contracts.confirmContract).mockResolvedValue({ id: 40 } as never);
    await open(saved({ customerPhone: null }));
    await fill();

    expect(confirmButton().disabled).toBe(true);
    type("Correo", "ana@example.com");
    fireEvent.click(confirmButton());

    await screen.findByRole("link", { name: "Ver reserva del cliente" });
    expect(sent()[0][0]).toMatchObject({ clientEmail: "ana@example.com" });
    expect(sent()[0][0]).not.toHaveProperty("clientPhone");
  });

  it("asks for the event date when the quote has none", async () => {
    vi.mocked(contracts.confirmContract).mockResolvedValue({ id: 40 } as never);
    await open(saved({ eventDate: null }));
    await fill();

    expect(confirmButton().disabled).toBe(true);
    type("Fecha del evento", "2027-03-20");
    fireEvent.click(confirmButton());

    await screen.findByRole("link", { name: "Ver reserva del cliente" });
    expect(sent()[0][0]).toMatchObject({ eventDate: "2027-03-20" });
  });

  it("asks to extend an expired quote first", async () => {
    await open(saved({ expired: true }));
    await fill();

    expect(confirmButton().disabled).toBe(true);
    expect(form().textContent).toContain(
      "Extiende la cotización antes de confirmar."
    );
  });

  it("names the clashing booking and keeps what was captured", async () => {
    vi.mocked(contracts.confirmContract).mockRejectedValue(
      rejection(409, { conflicts: [{ id: 1, title: "Luis" }] })
    );
    await open();
    await fill();
    fireEvent.click(confirmButton());

    await screen.findByText(/Ya existe una reserva \("Luis"\)/);
    expect(
      (within(form()).getByLabelText("Anticipo") as HTMLInputElement).value
    ).toBe("500");
    await waitFor(() => expect(confirmButton().disabled).toBe(false));
    fireEvent.click(confirmButton());
    await waitFor(() => expect(sent()).toHaveLength(2));
    expect(sent()[1][0].confirmationKey).not.toBe(sent()[0][0].confirmationKey);
  });

  it("asks for a phone again when the quoted one is unusable", async () => {
    vi.mocked(contracts.confirmContract).mockResolvedValue({ id: 40 } as never);
    await open(saved({ customerPhone: "x" }));
    await fill();

    type("Teléfono", "123");
    expect(confirmButton().disabled).toBe(true);
    expect(form().textContent).toContain("El teléfono debe tener 10 dígitos.");
    type("Teléfono", "5587654321");
    type("Teléfono", "55876543210");
    fireEvent.click(confirmButton());

    await screen.findByRole("link", { name: "Ver reserva del cliente" });
    expect(sent()[0][0]).toMatchObject({ clientPhone: "5587654321" });
  });

  it.each([
    [409, { conflicts: [{ id: 1, title: "Luis" }] }],
    [400, { code: 69 }],
  ])("says a %s rejection registered nothing", async (status, data) => {
    vi.mocked(contracts.confirmContract).mockRejectedValue(
      rejection(status, data)
    );
    await open();
    await fill();
    fireEvent.click(confirmButton());

    expect((await within(form()).findByRole("alert")).textContent).toContain(
      "La venta no quedó registrada. No cobres otra vez el anticipo de $500"
    );
  });

  it("keeps the captured deposit when a retry after reloading is rejected", async () => {
    vi.mocked(contracts.confirmContract).mockRejectedValueOnce(
      new AxiosError("Network Error")
    );
    await open();
    await fill();
    fireEvent.click(confirmButton());
    await screen.findByText(/No sabemos si la venta quedó registrada/);
    cleanup();

    vi.mocked(contracts.confirmContract).mockRejectedValueOnce(
      rejection(409, { conflicts: [] })
    );
    await open();
    fireEvent.click(button("Comprobar y reintentar"));

    await within(form()).findByText(/No cobres otra vez el anticipo de \$500/);
    await within(form()).findByRole("option", { name: "Sam" });
    await waitFor(() => expect(confirmButton().disabled).toBe(false));
    expect(
      (within(form()).getByLabelText("Anticipo") as HTMLInputElement).value
    ).toBe("500");
  });

  it("repeats the same attempt after a lost response, even after reloading", async () => {
    vi.mocked(contracts.confirmContract).mockRejectedValueOnce(
      new AxiosError("Network Error")
    );
    await open();
    await fill();
    fireEvent.click(confirmButton());

    await screen.findByText(/No sabemos si la venta quedó registrada/);
    expect(screen.queryByText("Convertida en contrato")).toBeNull();
    cleanup();

    vi.mocked(contracts.confirmContract).mockResolvedValue({ id: 40 } as never);
    await open();
    expect(
      within(form()).queryByRole("button", {
        name: "Confirmar y registrar anticipo",
      })
    ).toBeNull();
    fireEvent.click(button("Comprobar y reintentar"));

    await screen.findByRole("link", { name: "Ver reserva del cliente" });
    expect(sent()[1][0]).toEqual(sent()[0][0]);
    expect(window.localStorage.length).toBe(0);
  });

  it("shows the contract instead of the form once converted", async () => {
    await open(saved({ contractId: 40 }));

    expect(screen.getByText("Convertida en contrato")).toBeTruthy();
    expect(
      screen.queryByRole("region", { name: "Confirmar contrato" })
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Renovar" })).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    expect(document.querySelector("fieldset")?.matches(":disabled")).toBe(true);
  });
});
