import { describe, expect, it } from "vitest";
import {
  buildContractOptions,
  canCreateEvent,
  matchesContractSearch,
} from "../contractOptions";

const booking = (over = {}) => ({
  id: 1,
  status: "confirmed",
  purpose: "event",
  eventDate: "2027-01-16",
  serviceStartsAt: "2027-01-17T00:00:00.000Z",
  serviceEndsAt: "2027-01-17T05:00:00.000Z",
  title: null,
  venueName: "Jardín Demo",
  ...over,
});
const contract = (over = {}) =>
  ({
    id: 1,
    sku: "C-1042",
    clientName: "Mariana Ejemplo",
    status: "active",
    eventToken: null,
    bookings: [booking()],
    ...over,
  }) as any;
const TODAY = "2026-12-28";
const [mariana] = buildContractOptions([contract()], TODAY);

describe("canCreateEvent", () => {
  it.each([
    ["active", null, true],
    ["confirmed", null, true],
    ["cancelled", null, false],
    ["inactive", null, false],
    ["finalized", null, false],
    ["active", "token", false],
  ])("status %s with event token %s: %s", (status, eventToken, expected) => {
    expect(canCreateEvent(contract({ status, eventToken }))).toBe(expected);
  });
});

describe("buildContractOptions", () => {
  it("shows the date, Mexico City schedule and venue of the event booking", () => {
    const [option] = buildContractOptions(
      [
        contract({
          bookings: [
            booking({ id: 9, purpose: "trial_makeup", eventDate: "2026-12-30", venueName: "Estudio" }),
            booking(),
          ],
        }),
      ],
      TODAY,
    );
    expect(option).toEqual({
      id: 1,
      sku: "C-1042",
      clientName: "Mariana Ejemplo",
      eventDate: "2027-01-16",
      day: "16",
      month: "ene",
      year: "2027",
      schedule: "18:00 a 23:00",
      venueName: "Jardín Demo",
    });
  });

  it("marks a contract without an event booking as undated", () => {
    const [option] = buildContractOptions(
      [contract({ bookings: [booking({ purpose: "meeting" })] })],
      TODAY,
    );
    expect(option).toMatchObject({ eventDate: null, schedule: null, venueName: null });
  });

  it("tolerates an API response without bookings", () => {
    const [option] = buildContractOptions([contract({ bookings: undefined })], TODAY);
    expect(option.eventDate).toBeNull();
  });

  it("orders by booking date: upcoming first, then past and undated ones", () => {
    const dated = (id: number, eventDate: string) =>
      contract({ id, bookings: [booking({ eventDate })] });
    const ids = buildContractOptions(
      [
        contract({ id: 1, bookings: [] }),
        dated(2, "2026-11-01"),
        dated(3, "2027-02-06"),
        dated(4, TODAY),
        dated(5, "2026-12-01"),
        contract({ id: 6, status: "cancelled" }),
      ],
      TODAY,
    ).map((option) => option.id);
    expect(ids).toEqual([4, 3, 5, 2, 1]);
  });
});

describe("matchesContractSearch", () => {
  it.each([
    "mariana",
    "c-1042",
    "16 ene",
    "16 de enero",
    "16/01/2027",
    "2027-01-16",
    "jardin",
    "  ",
  ])("finds the contract by %j", (term) => {
    expect(matchesContractSearch(mariana, term)).toBe(true);
  });

  it("rejects a term that belongs to another contract", () => {
    expect(matchesContractSearch(mariana, "17 ene")).toBe(false);
    expect(matchesContractSearch(mariana, "carlos")).toBe(false);
  });
});
