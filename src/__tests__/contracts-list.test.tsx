// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as contracts from "../api/services/contractService";
import ContractsListPage from "../pages/contracts";

vi.mock("../api/services/contractService");
vi.mock("@layout/index", () => ({ default: () => null }));
vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));

const booking = (purpose: string, eventDate: string) => ({
  id: 1,
  purpose,
  eventDate,
});

const contract = (over: object) => ({
  id: 7,
  sku: "C-7",
  clientName: "Ana",
  clientPhone: "55",
  token: "tok-7",
  status: "confirmed",
  origin: "quoter",
  bookings: [],
  ...over,
});

const listed = (...rows: object[]) =>
  vi.mocked(contracts.getContracts).mockResolvedValueOnce(rows as never);

const rows = () => screen.getAllByRole("row").slice(1);
const clients = () =>
  rows().map((row) => within(row).getAllByRole("cell")[1].textContent);

beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

describe("contract list", () => {
  it("opens sorted by event date and sorts both ways, undated last", async () => {
    listed(
      contract({ id: 1, clientName: "Undated" }),
      contract({
        id: 2,
        clientName: "Feb 2027",
        bookings: [booking("event", "2027-02-01")],
      }),
      contract({
        id: 3,
        clientName: "Dec 2026",
        bookings: [booking("event", "2026-12-31")],
      }),
      contract({
        id: 4,
        clientName: "Jan 2027",
        bookings: [booking("event", "2027-01-15")],
      }),
    );
    render(<ContractsListPage />);
    await screen.findByText("Undated");
    expect(clients()).toEqual(["Dec 2026", "Jan 2027", "Feb 2027", "Undated"]);

    const header = () =>
      screen.getByRole("columnheader", { name: /Fecha del evento/ });
    fireEvent.click(header());
    expect(clients()).toEqual(["Feb 2027", "Jan 2027", "Dec 2026", "Undated"]);

    fireEvent.click(header());
    expect(clients()).toEqual(["Dec 2026", "Jan 2027", "Feb 2027", "Undated"]);
  });

  it("shows only the date of the event booking", async () => {
    listed(
      contract({
        id: 1,
        bookings: [
          booking("other", "2027-01-05"),
          booking("event", "2027-03-01"),
        ],
      }),
      contract({ id: 2, bookings: [booking("other", "2027-01-06")] }),
    );
    render(<ContractsListPage />);
    await screen.findByText("Sin fecha");
    expect(rows()[0].textContent).toContain("01 mar 2027");
    expect(rows()[1].textContent).toContain("Sin fecha");
    expect(screen.queryByText(/ene 2027/)).toBeNull();
  });

  it("offers opening the contract as its only action", async () => {
    listed(contract({}));
    const { container } = render(<ContractsListPage />);
    await screen.findByText("Ana");
    const actions = within(rows()[0]).getAllByRole("cell").at(-1)!;
    expect(
      within(actions)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([["Ver contrato", "/contracts/7"]]);
    expect(within(actions).queryByRole("button")).toBeNull();
    expect(container.querySelector("tbody i")).toBeNull();
    expect(screen.queryByText("tok-7")).toBeNull();
  });

  it("keeps the cancelled badge and asks for finalized contracts on demand", async () => {
    listed(contract({ status: "cancelled" }));
    listed(contract({ clientName: "Finished", status: "finalized" }));
    render(<ContractsListPage />);
    expect(await screen.findByText("Cancelado")).toBeTruthy();
    expect(contracts.getContracts).toHaveBeenLastCalledWith({
      includeFinalized: false,
    });

    fireEvent.click(screen.getByLabelText("Incluir finalizados"));
    await waitFor(() => expect(screen.getByText("Finished")).toBeTruthy());
    expect(contracts.getContracts).toHaveBeenLastCalledWith({
      includeFinalized: true,
    });
  });
});
