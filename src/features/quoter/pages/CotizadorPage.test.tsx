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
import type { CatalogService } from "../../catalog/types";
import type { CalculatePayload, QuoteResult } from "../types";
import { CotizadorPage } from "./CotizadorPage";

vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../../../api/services/catalogService");
vi.mock("../../../api/services/quoterService");

const product = (id: number, name: string, suggestedPrice: number | null) => ({
  id,
  name,
  description: `Descripción de ${name}`,
  suggestedPrice,
  active: true,
});
const tattoos = product(1, "Tatuajes temporales", 500);
const album = product(2, "Álbum", 250);
const lights = product(3, "Luces", null);
const retired = { ...product(4, "Stickers", 10), active: false };

const service = (
  id: number,
  name: string,
  patch: Partial<CatalogService> = {}
): CatalogService => ({
  id,
  name,
  description: `Descripción de ${name}`,
  suggestedPrice: 1500,
  active: true,
  availableForSale: true,
  unavailableReasons: [],
  components: [
    { id: 1, productId: 1, quantity: 20, text: null, product: tattoos },
    {
      id: 2,
      productId: null,
      quantity: null,
      text: "1 persona atendiendo",
      product: null,
    },
  ],
  ...patch,
});
const glitterBar = service(7, "Glitter Bar móvil");
const blocked = service(8, "Photobooth", {
  availableForSale: false,
  unavailableReasons: ["INACTIVE_PRODUCT"],
});

const answer = (payload: CalculatePayload): QuoteResult => {
  const lines = payload.lines.map((line) => {
    const initial =
      line.unitPrice === null ? null : line.unitPrice * line.quantity;
    return {
      initial,
      gift: 0,
      discounts: (line.discounts ?? []).map((discount) => discount.value),
      total: initial,
    };
  });
  const initial = lines.reduce((sum, line) => sum + (line.initial ?? 0), 0);
  return {
    lines,
    discounts: (payload.discounts ?? []).map((discount) => discount.value),
    initial,
    savings: 0,
    total: initial,
    complete: lines.every((line) => line.initial !== null),
    warnings: [],
  };
};

const lastPayload = () =>
  vi.mocked(quoter.calculateQuote).mock.calls.at(-1)?.[0];
const type = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });
const click = (name: string, scope: HTMLElement = document.body) =>
  fireEvent.click(within(scope).getByRole("button", { name }));
const line = (name: string) => screen.getByRole("region", { name });
const summary = () => screen.getByRole("region", { name: "Resumen" });
const totalIs = (text: string) =>
  waitFor(() =>
    expect(within(summary()).getByTestId("quote-total").textContent).toBe(text)
  );

const open = async () => {
  render(<CotizadorPage />);
  await screen.findByLabelText("Buscar producto o servicio");
};
const search = (name: string) =>
  type(screen.getByLabelText("Buscar producto o servicio"), name);
const add = (name: string, quantity?: string) => {
  search(name);
  if (quantity)
    type(screen.getByLabelText(`Cantidad de ${name} para agregar`), quantity);
  click(`Agregar ${name}`);
};

const changeFinalPrice = () =>
  fireEvent.click(within(summary()).getByLabelText("Alterar precio final"));

describe("CotizadorPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(catalog.getCatalogProducts).mockResolvedValue([
      tattoos,
      album,
      lights,
      retired,
    ]);
    vi.mocked(catalog.getCatalogServices).mockResolvedValue([
      glitterBar,
      blocked,
    ]);
    vi.mocked(quoter.getQuotePromotions).mockResolvedValue([]);
    vi.mocked(quoter.getQuoteTemplates).mockResolvedValue([]);
    vi.mocked(quoter.calculateQuote).mockImplementation(async (payload) =>
      answer(payload)
    );
  });

  it("searches by name, describes and adds with a typed quantity", async () => {
    await open();
    search(retired.name);
    screen.getByText("Nada coincide con la búsqueda.");

    search("album");
    expect(screen.queryByText(glitterBar.name)).toBeNull();
    screen.getByText("Descripción de Álbum");
    add("Álbum", "3");

    await totalIs("$750.00");
    expect(lastPayload()).toEqual({
      lines: [{ quantity: 3, unitPrice: 250, giftUnits: 0, discounts: [] }],
      discounts: [],
    });
  });

  it("shows results from the third character and closes them after adding", async () => {
    await open();
    expect(screen.queryByText("Descripción de Álbum")).toBeNull();

    search(" al ");
    expect(screen.queryByText("Descripción de Álbum")).toBeNull();
    screen.getByText("Escribe al menos 3 letras.");

    search("alb");
    screen.getByText("Descripción de Álbum");

    click("Agregar Álbum");
    const input = screen.getByLabelText<HTMLInputElement>(
      "Buscar producto o servicio"
    );
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
    expect(screen.queryByText("Descripción de Álbum")).toBeNull();
    screen.getByText("Se agregó «Álbum».");
    line("Álbum");
  });

  it("closes the results with Escape", async () => {
    await open();
    search("album");
    fireEvent.keyDown(screen.getByLabelText("Buscar producto o servicio"), {
      key: "Escape",
    });
    expect(screen.queryByText("Descripción de Álbum")).toBeNull();
  });

  it("does not offer a blocked service", async () => {
    await open();
    search("Photobooth");
    screen.getByText("Tiene un producto incluido desactivado.");
    const button = screen.getByRole("button", {
      name: "Agregar Photobooth",
    });
    expect((button as HTMLButtonElement).disabled).toBe(true);
  });

  it("customizes the included items without repricing or touching another line", async () => {
    await open();
    add(glitterBar.name);
    add(glitterBar.name);
    const [first, second] = screen.getAllByRole("region", {
      name: glitterBar.name,
    });
    await totalIs("$3,000.00");

    click("Editar lo incluido", first);
    click("Quitar Tatuajes temporales", first);
    type(
      within(first).getByDisplayValue("1 persona atendiendo"),
      "2 personas atendiendo"
    );
    type(within(first).getByLabelText("Producto a incluir"), "2");
    click("Agregar incluido", first);

    within(first).getByDisplayValue("2 personas atendiendo");
    within(first).getByLabelText("Cantidad de Álbum");
    click("Editar lo incluido", second);
    within(second).getByLabelText("Cantidad de Tatuajes temporales");
    within(second).getByDisplayValue("1 persona atendiendo");
    await totalIs("$3,000.00");
    expect(glitterBar.components).toHaveLength(2);
  });

  it("shows what several units of a service deliver", async () => {
    await open();
    add(glitterBar.name, "2");

    const delivered = within(line(glitterBar.name)).getByRole("list", {
      name: "Entrega en total",
    });
    expect(delivered.textContent).toContain("40 × Tatuajes temporales");
    expect(delivered.textContent).toContain("2 × 1 persona atendiendo");
  });

  it("charges a product apart from the same product included in a service", async () => {
    await open();
    add(glitterBar.name);
    add(tattoos.name);
    type(within(line(tattoos.name)).getByLabelText("Precio de venta"), "400");

    await totalIs("$1,900.00");
    expect(lastPayload()?.lines.map((item) => item.unitPrice)).toEqual([
      1500, 400,
    ]);
    click("Editar lo incluido", line(glitterBar.name));
    expect(
      (
        within(line(glitterBar.name)).getByLabelText(
          "Cantidad de Tatuajes temporales"
        ) as HTMLInputElement
      ).value
    ).toBe("20");
    expect(tattoos.suggestedPrice).toBe(500);
  });

  it("asks for the price of an item without a suggested one", async () => {
    await open();
    add(lights.name);
    const price = within(line(lights.name)).getByLabelText(
      "Precio de venta"
    ) as HTMLInputElement;
    expect(price.value).toBe("");
    await within(summary()).findByText(
      "Total incompleto: falta capturar precios."
    );
    within(line(lights.name)).getByText("Captura el precio de venta.");

    type(price, "100");
    await totalIs("$100.00");
    expect(within(summary()).queryByText(/Total incompleto/)).toBeNull();
  });

  it("sells on the line and discounts in the summary, removable keeping the items", async () => {
    await open();
    add(album.name, "4");
    const card = line(album.name);
    for (const label of [
      "Unidades de regalo",
      "Descuento al concepto",
      "Tipo de descuento al concepto",
    ]) {
      expect(within(card).queryByLabelText(label)).toBeNull();
    }
    expect(
      within(card).queryByRole("button", { name: "Descontar" })
    ).toBeNull();

    type(within(summary()).getByLabelText("Descuento al total"), "50");
    click("Descontar", summary());
    await waitFor(() =>
      expect(lastPayload()).toEqual({
        lines: [{ quantity: 4, unitPrice: 250, giftUnits: 0, discounts: [] }],
        discounts: [{ type: "amount", value: 50 }],
      })
    );

    click("Quitar descuento al total 1", summary());
    await waitFor(() => expect(lastPayload()?.discounts).toEqual([]));
    expect(lastPayload()?.lines).toHaveLength(1);
  });

  it("asks for a final price only when the seller chooses to change it", async () => {
    await open();
    add(album.name);
    await totalIs("$250.00");
    const price = () => within(summary()).queryByLabelText("Precio final");
    const fix = () =>
      within(summary()).queryByRole("button", { name: "Fijar precio" });
    expect(price()).toBeNull();
    expect(fix()).toBeNull();

    changeFinalPrice();
    expect(fix()).not.toBeNull();
    type(price() as HTMLElement, "300");
    click("Fijar precio", summary());
    within(summary()).getByText(/debe ser menor/);

    changeFinalPrice();
    expect(price()).toBeNull();
    expect(within(summary()).queryByText(/debe ser menor/)).toBeNull();
    changeFinalPrice();
    expect((price() as HTMLInputElement).value).toBe("");
  });

  it("breaks down only what the sale has", async () => {
    await open();
    add(album.name);
    await totalIs("$250.00");

    expect(summary().textContent).toContain("Importe$250.00");
    for (const label of ["Cortesías", "Descuentos", "Ahorro"]) {
      expect(within(summary()).queryByText(label)).toBeNull();
    }
    within(summary()).getByText("Total a pagar");
  });

  it("turns a final price into a fixed discount that stays when items are added", async () => {
    await open();
    add(glitterBar.name, "2");
    await totalIs("$3,000.00");

    changeFinalPrice();
    type(within(summary()).getByLabelText("Precio final"), "2840");
    click("Fijar precio", summary());
    await waitFor(() =>
      expect(lastPayload()?.discounts).toEqual([{ type: "amount", value: 160 }])
    );
    add(album.name);
    await waitFor(() => expect(lastPayload()?.lines).toHaveLength(2));
    expect(lastPayload()?.discounts).toEqual([{ type: "amount", value: 160 }]);
  });

  it("rejects a final price that is not below the total", async () => {
    await open();
    add(album.name);
    await totalIs("$250.00");

    changeFinalPrice();
    type(within(summary()).getByLabelText("Precio final"), "300");
    click("Fijar precio", summary());

    screen.getByText("El precio final debe ser menor que el total actual.");
    expect(lastPayload()?.discounts).toEqual([]);
  });

  it("shows initial amount, courtesies, savings, total and capped warnings", async () => {
    vi.mocked(quoter.calculateQuote).mockResolvedValue({
      lines: [{ initial: 100, gift: 20, discounts: [80], total: 0 }],
      discounts: [],
      initial: 100,
      savings: 100,
      total: 0,
      complete: true,
      warnings: [
        { code: "DISCOUNT_CAPPED", line: 0, discount: 0 },
        { code: "GIFT_CAPPED", line: 0 },
      ],
    });
    await open();
    add(album.name);
    const card = line(album.name);
    await within(card).findByText(
      "El descuento supera el importe; se aplica solo lo disponible."
    );
    within(card).getByText("Las unidades de regalo superan la cantidad.");
    expect(summary().textContent).toContain("Importe$100.00");
    expect(summary().textContent).toContain("Cortesías−$20.00");
    expect(summary().textContent).toContain("Descuentos−$80.00");
    expect(summary().textContent).toContain("Ahorro$100.00");
    await totalIs("$0.00");
  });

  it("does not calculate with an invalid quantity", async () => {
    await open();
    add(album.name);
    await totalIs("$250.00");
    vi.mocked(quoter.calculateQuote).mockClear();

    type(within(line(album.name)).getByLabelText("Cantidad"), "0");

    within(summary()).getByText(
      "Corrige los campos marcados para calcular el total."
    );
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(quoter.calculateQuote).not.toHaveBeenCalled();
  });

  it("lets the seller retry a failed calculation", async () => {
    vi.mocked(quoter.calculateQuote).mockRejectedValueOnce(
      new Error("offline")
    );
    await open();
    add(album.name);

    await within(summary()).findByText("No pudimos calcular el total.");
    click("Reintentar", summary());
    await totalIs("$250.00");
  });

  it("ignores a late response for an older version of the sale", async () => {
    let release: (result: QuoteResult) => void = () => {};
    vi.mocked(quoter.calculateQuote).mockImplementationOnce(
      () => new Promise((resolve) => (release = resolve))
    );
    await open();
    add(album.name);
    await waitFor(() => expect(quoter.calculateQuote).toHaveBeenCalledTimes(1));
    const stale = answer(lastPayload() as CalculatePayload);

    type(within(line(album.name)).getByLabelText("Cantidad"), "2");
    await totalIs("$500.00");
    release(stale);
    await new Promise((resolve) => setTimeout(resolve, 0));
    await totalIs("$500.00");
  });

  it("removes a line", async () => {
    await open();
    add(album.name);
    click(`Quitar renglón ${album.name}`);
    expect(screen.queryByRole("region", { name: album.name })).toBeNull();
  });
});
