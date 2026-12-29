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
import * as quoter from "../../../api/services/quoterService";
import * as users from "../../../api/services/usersService";
import { QuoteBuilder } from "../components/QuoteBuilder";
import type { QuoterPromotion, QuoteTemplate, SavedQuote } from "../types";

vi.mock("../../../api/services/brandService", () => ({
  getBrands: vi.fn(async () => []),
}));
vi.mock("../../../api/services/quoterService");
vi.mock("../../../api/services/usersService");

const booth = {
  id: 1,
  name: "Photobooth",
  description: "Cabina",
  suggestedPrice: 10000,
  active: true,
};
const unpriced = { ...booth, id: 2, name: "Álbum", suggestedPrice: null };

const item = (of: typeof booth | typeof unpriced, quantity = 1) => ({
  productId: of.id,
  serviceId: null,
  quantity,
  components: null,
  product: of as typeof booth,
  service: null,
  unavailableReasons: [],
});

const tenPercent: QuoterPromotion = {
  id: 31,
  name: "10% Photobooth",
  type: "percent",
  value: 10,
  giftProductId: null,
  giftServiceId: null,
  active: true,
  giftProduct: null,
  giftService: null,
  unavailableReasons: [],
};

const template = (
  id: number,
  name: string,
  items: QuoteTemplate["items"],
  expoPromotionId: number | null = null
): QuoteTemplate => ({
  id,
  name,
  active: true,
  expoPromotionId,
  expoGiftUnits: null,
  items,
});

const quote = {
  id: 9,
  contractId: null,
  brandId: 1,
  customerName: "Ana",
  customerPhone: "5512345678",
  customerEmail: null,
  eventDate: null,
  startTime: null,
  endTime: null,
  validUntil: "2027-01-15",
  status: "active",
  expired: false,
  leadSource: null,
  lastFollowUp: null,
  followUps: [],
  total: 0,
  discounts: [],
  items: [],
} as unknown as SavedQuote;

const packages = () => screen.getByRole("region", { name: "Paquetes" });
const card = async (name: string) =>
  within(await screen.findByRole("region", { name: "Paquetes" })).findByRole(
    "button",
    { name: new RegExp(`^${name}`) }
  );
const step = (name: string) =>
  within(screen.getByRole("navigation", { name: "Pasos" })).getByRole(
    "button",
    { name }
  );
/** jsdom has no layout: a phone hides what carries Bootstrap's `d-none`. */
const onPhone = (element: HTMLElement) => !element.closest(".d-none");
const bar = () => screen.getByTestId("bar-total").textContent;

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(users.getUsers).mockResolvedValue([]);
  vi.mocked(quoter.getQuotePromotions).mockResolvedValue([tenPercent]);
  vi.mocked(quoter.getQuoteTemplates).mockResolvedValue([
    template(1, "Cabina", [item(booth, 2)], 31),
    template(2, "Recuerdos", [item(unpriced)]),
  ]);
  vi.mocked(quoter.getQuoteTemplate).mockResolvedValue(
    template(1, "Cabina", [item(booth, 2)])
  );
  vi.mocked(quoter.calculateQuote).mockImplementation(async ({ lines }) => ({
    lines: lines.map(() => ({
      initial: 20000,
      gift: 0,
      discounts: [],
      total: 20000,
    })),
    discounts: [],
    initial: 20000,
    savings: 0,
    total: 20000,
    complete: true,
    warnings: [],
  }));
});

afterEach(cleanup);

const builder = (props: Partial<Parameters<typeof QuoteBuilder>[0]> = {}) =>
  render(<QuoteBuilder products={[booth]} services={[]} {...props} />);

describe("package cards", () => {
  it("shows the name and price of each package", async () => {
    builder();

    expect((await card("Cabina")).textContent).toContain("$20,000.00");
    expect((await card("Recuerdos")).textContent).toContain("—");
    expect((await card("Cabina")).textContent).not.toContain("10%");
  });

  it("shows its promotion at the expo", async () => {
    builder({ atExpo: true });

    await waitFor(async () =>
      expect((await card("Cabina")).textContent).toContain("10% Photobooth")
    );
  });

  it("does not offer a promotion that would not apply", async () => {
    vi.mocked(quoter.getQuotePromotions).mockResolvedValue([
      { ...tenPercent, active: false },
    ]);
    builder({ atExpo: true });

    await card("Cabina");
    await waitFor(() => expect(quoter.getQuotePromotions).toHaveBeenCalled());
    expect(packages().textContent).not.toContain("10%");
  });
});

describe("total and steps", () => {
  it("has no fixed total outside the expo", async () => {
    builder();
    await card("Cabina");

    expect(screen.queryByTestId("bar-total")).toBeNull();
  });

  it("sums up on a phone what was added and leads to the next step", async () => {
    builder();
    await card("Cabina");
    const summary = () => screen.queryByTestId("bar-summary");
    const next = () => screen.queryByRole("button", { name: "Continuar" });
    expect(summary()).toBeNull();
    expect(next()).toBeNull();

    fireEvent.click(await card("Cabina"));
    await waitFor(() =>
      expect(summary()?.textContent).toBe("1 producto · $20,000.00")
    );
    expect(summary()?.closest(".d-md-none")).not.toBeNull();

    fireEvent.click(next()!);
    expect(step("Revisar y ajustar").getAttribute("aria-current")).toBe("step");
    fireEvent.click(next()!);
    expect(step("Guardar").getAttribute("aria-current")).toBe("step");
    expect(next()).toBeNull();
  });

  it("warns in the phone bar that prices are missing", async () => {
    vi.mocked(quoter.calculateQuote).mockResolvedValue({
      lines: [],
      discounts: [],
      initial: 0,
      savings: 0,
      total: 0,
      complete: false,
      warnings: [],
    });
    builder();
    fireEvent.click(await card("Cabina"));

    await screen.findByText("Faltan precios.");
  });

  it("keeps the total in the expo bar as the sale changes", async () => {
    builder({ atExpo: true });
    expect(bar()).toBe("—");

    fireEvent.click(await card("Cabina"));

    await waitFor(() => expect(bar()).toBe("$20,000.00"));
  });

  it("walks a phone through package, negotiation and saving", async () => {
    builder();
    fireEvent.click(await card("Cabina"));
    const summary = () => screen.getByRole("region", { name: "Resumen" });
    const name = () => screen.getByLabelText("Nombre del cliente");

    expect(onPhone(packages())).toBe(true);
    expect(onPhone(name())).toBe(false);

    fireEvent.click(step("Revisar y ajustar"));
    expect(onPhone(packages())).toBe(false);
    expect(onPhone(summary())).toBe(true);
    expect(step("Revisar y ajustar").getAttribute("aria-current")).toBe("step");

    fireEvent.click(step("Guardar"));
    expect(onPhone(summary())).toBe(false);
    expect(onPhone(name())).toBe(true);
  });

  it("keeps what was captured when going back a step", async () => {
    builder();
    fireEvent.click(await card("Cabina"));
    fireEvent.click(step("Guardar"));
    fireEvent.change(screen.getByLabelText("Nombre del cliente"), {
      target: { value: "Ana" },
    });

    fireEvent.click(step("Paquete"));
    fireEvent.click(step("Guardar"));

    expect(
      (screen.getByLabelText("Nombre del cliente") as HTMLInputElement).value
    ).toBe("Ana");
  });

  it("names the last step after closing a sale", async () => {
    builder({ atExpo: true, renderSale: () => <p>Cierre</p> });

    fireEvent.click(step("Cerrar"));

    expect(onPhone(screen.getByText("Cierre"))).toBe(true);
  });

  it("opens a saved quote on the negotiation", async () => {
    builder({ quote });

    expect(step("Revisar y ajustar").getAttribute("aria-current")).toBe("step");
  });

  it("opens an attempted sale on the closing step", () => {
    builder({
      initialOffer: { items: [], discounts: [] },
      renderSale: () => <p>Cierre</p>,
    });

    expect(onPhone(screen.getByText("Cierre"))).toBe(true);
  });

  it("has no steps while building a template", async () => {
    builder({ authoring: true });
    await card("Cabina");

    expect(screen.queryByRole("navigation", { name: "Pasos" })).toBeNull();
    expect(onPhone(packages())).toBe(true);
    expect(
      onPhone(screen.getByRole("region", { name: "Plantillas guardadas" }))
    ).toBe(true);
  });

  it("offers to confirm a contract only for a saved quote", async () => {
    builder();
    await card("Cabina");

    expect(
      screen.queryByRole("region", { name: "Confirmar contrato" })
    ).toBeNull();
  });
});
