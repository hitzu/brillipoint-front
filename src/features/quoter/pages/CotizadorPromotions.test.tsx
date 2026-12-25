// @vitest-environment jsdom
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as catalog from "../../../api/services/catalogService";
import * as quoter from "../../../api/services/quoterService";
import type { CalculatePayload, QuoterPromotion } from "../types";
import { CotizadorPage } from "./CotizadorPage";

vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../../../api/services/catalogService");
vi.mock("../../../api/services/quoterService");

const sellableService = (id: number, name: string, price: number) => ({
  id,
  name,
  description: name,
  suggestedPrice: price,
  active: true,
  availableForSale: true,
  unavailableReasons: [],
  components: [
    { id, productId: null, quantity: null, text: "30 minutos", product: null },
  ],
});
const photobooth = sellableService(1, "Photobooth", 2900);
const glitter = sellableService(2, "Glitter Bar", 800);

const promotion = (
  id: number,
  name: string,
  patch: Partial<QuoterPromotion>
): QuoterPromotion => ({
  id,
  name,
  type: "percent",
  value: 10,
  giftProductId: null,
  giftServiceId: null,
  active: true,
  giftProduct: null,
  giftService: null,
  unavailableReasons: [],
  ...patch,
});
const tenPercent = promotion(1, "Aniversario", {});
const freeGlitter = promotion(2, "Glitter de regalo", {
  type: "gift",
  value: null,
  giftServiceId: 2,
  giftService: glitter,
});
const blockedGift = promotion(3, "Regalo bloqueado", {
  type: "gift",
  value: null,
  giftServiceId: 2,
  giftService: glitter,
  unavailableReasons: ["INACTIVE_PRODUCT"],
});
const inactive = promotion(4, "Vieja", { active: false });

const lastPayload = () =>
  vi.mocked(quoter.calculateQuote).mock.calls.at(-1)?.[0];
const click = (name: string, scope: HTMLElement = document.body) =>
  fireEvent.click(within(scope).getByRole("button", { name }));
const type = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });
const panel = () => screen.getByRole("region", { name: "Promociones" });
const lines = (name: string) => screen.queryAllByRole("region", { name });
const open = async () => {
  render(<CotizadorPage />);
  await screen.findByText(tenPercent.name);
};
/** The catalogue only shows what is searched. */
const add = (name: string, action = "Agregar") => {
  fireEvent.change(screen.getByLabelText("Buscar producto o servicio"), {
    target: { value: name },
  });
  click(`${action} ${name}`);
};
const sent = (expected: Partial<CalculatePayload>) =>
  waitFor(() => expect(lastPayload()).toMatchObject(expected));

describe("Cotizador promotions", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(catalog.getCatalogProducts).mockResolvedValue([]);
    vi.mocked(catalog.getCatalogServices).mockResolvedValue([
      photobooth,
      glitter,
    ]);
    vi.mocked(quoter.getQuoteTemplates).mockResolvedValue([]);
    vi.mocked(quoter.getQuotePromotions).mockResolvedValue([
      tenPercent,
      freeGlitter,
      blockedGift,
      inactive,
    ]);
    vi.mocked(quoter.calculateQuote).mockImplementation(async (payload) => ({
      lines: payload.lines.map(() => ({
        initial: 0,
        gift: 0,
        discounts: [],
        total: 0,
      })),
      discounts: [],
      initial: 0,
      savings: 0,
      total: 0,
      complete: true,
      warnings: [],
    }));
  });

  it("applies a discount to one item, editable and accumulable", async () => {
    await open();
    add("Photobooth");
    const target = within(panel()).getByLabelText("Aplicar Aniversario a");
    const option = within(target).getByRole("option", {
      name: "1. Photobooth",
    }) as HTMLOptionElement;
    type(target, option.value);
    click("Aplicar Aniversario", panel());
    await sent({
      lines: [
        expect.objectContaining({
          discounts: [{ type: "percent", value: 10 }],
        }),
      ],
      discounts: [],
    });

    const card = lines("Photobooth")[0];
    within(card).getByText("Aniversario · %");
    type(within(card).getByLabelText("descuento 1"), "15");
    await sent({
      lines: [
        expect.objectContaining({
          discounts: [{ type: "percent", value: 15 }],
        }),
      ],
    });
    expect(tenPercent.value).toBe(10);

    click("Aplicar Aniversario", panel());
    await sent({
      lines: [
        expect.objectContaining({
          discounts: [
            { type: "percent", value: 15 },
            { type: "percent", value: 10 },
          ],
        }),
      ],
    });
  });

  it("applies a discount to the total by default", async () => {
    await open();
    add("Photobooth");
    within(panel()).getAllByRole("option", {
      name: "Aplicar a toda la cotización",
    });
    click("Aplicar Aniversario", panel());
    await sent({ discounts: [{ type: "percent", value: 10 }] });
  });

  it("adds a courtesy with its contents when the service is not there", async () => {
    await open();
    add("Photobooth");
    click("Aplicar Glitter de regalo", panel());

    click("Editar lo incluido", lines("Glitter Bar")[0]);
    within(lines("Glitter Bar")[0]).getByDisplayValue("30 minutos");
    await sent({
      lines: [
        expect.objectContaining({ quantity: 1, giftUnits: 0 }),
        expect.objectContaining({
          quantity: 1,
          giftUnits: 1,
          unitPrice: 800,
        }),
      ],
    });
  });

  it("can bonify the service already in the sale", async () => {
    await open();
    add("Glitter Bar");
    click("Aplicar Glitter de regalo", panel());
    click("Bonificar el existente", screen.getByRole("dialog"));

    expect(lines("Glitter Bar")).toHaveLength(1);
    await sent({
      lines: [expect.objectContaining({ quantity: 1, giftUnits: 1 })],
    });
  });

  it("shows the units given away on a line and takes them back", async () => {
    await open();
    add("Glitter Bar");
    click("Aplicar Glitter de regalo", panel());
    click("Bonificar el existente", screen.getByRole("dialog"));

    const card = lines("Glitter Bar")[0];
    within(card).getByText("Glitter de regalo · 1 de regalo");
    click("Quitar regalo", card);
    await sent({
      lines: [expect.objectContaining({ quantity: 1, giftUnits: 0 })],
    });
    expect(within(card).queryByText(/de regalo/)).toBeNull();
  });

  it("gives away every unit of a courtesy when its quantity changes", async () => {
    await open();
    click("Aplicar Glitter de regalo", panel());
    const quantity = within(lines("Glitter Bar")[0]).getByLabelText("Cantidad");
    type(quantity, "");
    type(quantity, "5");
    await sent({
      lines: [expect.objectContaining({ quantity: 5, giftUnits: 5 })],
    });
  });

  it("can add another free unit next to the one already there", async () => {
    await open();
    add("Glitter Bar");
    click("Aplicar Glitter de regalo", panel());
    click("Agregar otra gratis", screen.getByRole("dialog"));

    expect(lines("Glitter Bar")).toHaveLength(2);
    await sent({
      lines: [
        expect.objectContaining({ quantity: 1, giftUnits: 0 }),
        expect.objectContaining({ quantity: 1, giftUnits: 1 }),
      ],
    });
  });

  it("offers gifts first, explains blocked ones and hides inactive ones", async () => {
    await open();
    const buttons = within(panel())
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label"));
    expect(buttons).toEqual([
      "Aplicar Glitter de regalo",
      "Aplicar Regalo bloqueado",
      "Aplicar Aniversario",
    ]);
    within(panel()).getByText("Tiene un producto incluido desactivado.");
    expect(
      (
        within(panel()).getByRole("button", {
          name: "Aplicar Regalo bloqueado",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
  });

  it("offers no promotions while building a template", async () => {
    vi.mocked(quoter.createQuoteTemplate).mockResolvedValue({
      id: 1,
      name: "Boda",
      active: true,
      expoPromotionId: null,
      expoGiftUnits: null,
      items: [],
    });
    render(<CotizadorPage authoring />);
    await screen.findByLabelText("Buscar producto o servicio");
    add("Photobooth", "Agregar");

    expect(screen.queryByRole("region", { name: "Promociones" })).toBeNull();
    type(screen.getByLabelText("Nombre de la plantilla"), "Boda");
    click("Guardar como nueva");
    await waitFor(() =>
      expect(quoter.createQuoteTemplate).toHaveBeenCalledWith({
        name: "Boda",
        expoPromotionId: null,
        expoGiftUnits: null,
        items: [{ serviceId: 1, quantity: 1 }],
      })
    );
  });
});
