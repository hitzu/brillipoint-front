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
import { QuoteBuilder } from "../components/QuoteBuilder";
import type { QuoterPromotion, QuoteTemplate } from "../types";

vi.mock("../../../api/services/quoterService");

const product = (id: number, name: string, suggestedPrice: number) => ({
  id,
  name,
  description: name,
  suggestedPrice,
  active: true,
});
const booth = product(1, "Photobooth", 10000);
const glitter = product(2, "Glitter Bar", 5000);
const album = product(3, "Álbum", 500);

const item = (of: typeof booth) => ({
  productId: of.id,
  serviceId: null,
  quantity: 1,
  components: null,
  product: of,
  service: null,
  unavailableReasons: [],
});

const promotion = (
  patch: Partial<QuoterPromotion> & Pick<QuoterPromotion, "id" | "name">
): QuoterPromotion => ({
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
const tenPercent = promotion({ id: 31, name: "10% Photobooth" });
const fiveHundred = promotion({
  id: 32,
  name: "$500 de descuento",
  type: "amount",
  value: 500,
});
const freeAlbum = promotion({
  id: 33,
  name: "Álbum de regalo",
  type: "gift",
  value: null,
  giftProductId: 3,
  giftProduct: album,
});

const template = (
  id: number,
  name: string,
  of: (typeof booth)[],
  expoPromotionId: number | null = null,
  expoGiftUnits: number | null = null
): QuoteTemplate => ({
  id,
  name,
  active: true,
  expoPromotionId,
  expoGiftUnits,
  items: of.map(item),
});

let templates: QuoteTemplate[];
let promotions: QuoterPromotion[];

const click = (name: string, scope: HTMLElement = document.body) =>
  fireEvent.click(within(scope).getByRole("button", { name }));

const open = async (atExpo = true) => {
  render(
    <QuoteBuilder
      products={[booth, glitter, album]}
      services={[]}
      atExpo={atExpo}
    />
  );
  await screen.findByRole("button", { name: packageName(templates[0].name) });
};

const packageName = (name: string) => new RegExp(`^${name}`);
const choose = (name: string) =>
  fireEvent.click(
    within(screen.getByRole("region", { name: "Paquetes" })).getByRole(
      "button",
      { name: packageName(name) }
    )
  );

const alerts = () =>
  screen
    .getAllByRole("alert")
    .map((alert) => alert.textContent)
    .join(" ");

const line = (name: string) => screen.getByRole("region", { name });
const addPackage = async (name: string, lineName: string) => {
  choose(name);
  await screen.findByRole("region", { name: lineName });
};

/** What the screen asks the server to price. */
const priced = () => vi.mocked(quoter.calculateQuote).mock.lastCall![0];
const expectPriced = (expected: {
  lines: { type: string; value: number }[][];
  discounts: { type: string; value: number }[];
}) =>
  waitFor(() => {
    expect(priced().lines.map((each) => each.discounts)).toEqual(
      expected.lines
    );
    expect(priced().discounts).toEqual(expected.discounts);
  });

const percent = { type: "percent", value: 10 };
const amount = { type: "amount", value: 500 };

beforeEach(() => {
  vi.resetAllMocks();
  templates = [
    template(1, "Cabina", [booth], 31),
    template(2, "Brillos", [glitter], 32),
    template(3, "Recuerdo", [glitter], 33, 2),
    template(4, "Dúo", [booth, glitter], 31),
  ];
  promotions = [tenPercent, fiveHundred, freeAlbum];
  vi.mocked(quoter.getQuotePromotions).mockImplementation(
    async () => promotions
  );
  vi.mocked(quoter.getQuoteTemplates).mockImplementation(async () => templates);
  vi.mocked(quoter.getQuoteTemplate).mockImplementation(async (id) =>
    templates.find((each) => each.id === id)!
  );
  vi.mocked(quoter.calculateQuote).mockImplementation(async ({ lines }) => ({
    lines: lines.map(() => ({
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

afterEach(cleanup);

describe("packages at the expo", () => {
  it("applies a percentage to every line of the package", async () => {
    await open();
    await addPackage("Dúo", "Photobooth");

    await expectPriced({ lines: [[percent], [percent]], discounts: [] });
  });

  it("removes a package percentage from all its lines at once", async () => {
    await open();
    await addPackage("Dúo", "Photobooth");

    click("Quitar descuento 1", line("Photobooth"));

    await expectPriced({ lines: [[], []], discounts: [] });
  });

  it("applies a fixed amount once and keeps it when a product is removed", async () => {
    templates = [template(4, "Dúo", [booth, glitter], 32)];
    await open();
    await addPackage("Dúo", "Photobooth");
    await expectPriced({ lines: [[], []], discounts: [amount] });

    click("Quitar renglón Glitter Bar");

    await expectPriced({ lines: [[]], discounts: [amount] });
  });

  it("adds the gift as a courtesy whose units can change for this sale", async () => {
    await open();
    await addPackage("Recuerdo", "Álbum");

    const units = within(line("Álbum")).getByLabelText(
      "Unidades de regalo"
    ) as HTMLInputElement;
    expect(units.value).toBe("2");
    fireEvent.change(units, { target: { value: "1" } });
    await waitFor(() => expect(priced().lines[1].giftUnits).toBe(1));
  });

  it("keeps negotiating on the line and an open final price at Expo", async () => {
    await open();
    await addPackage("Cabina", "Photobooth");

    within(line("Photobooth")).getByLabelText("Unidades de regalo");
    within(line("Photobooth")).getByLabelText("Descuento al concepto");
    const summary = screen.getByRole("region", { name: "Resumen" });
    within(summary).getByLabelText("Precio final");
    expect(within(summary).queryByLabelText("Alterar precio final")).toBeNull();
    await within(summary).findByText("Importe inicial");
    within(summary).getByText("Ahorro");
  });

  it("does not apply the promotion in the cotizador", async () => {
    await open(false);
    await addPackage("Cabina", "Photobooth");

    await expectPriced({ lines: [[]], discounts: [] });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it.each([
    ["it was deactivated", { ...tenPercent, active: false }, "desactivada"],
    [
      "its gift cannot be sold",
      { ...tenPercent, unavailableReasons: ["PRODUCT_INACTIVE" as const] },
      "El producto está desactivado.",
    ],
    [
      "it became a gift without units",
      { ...freeAlbum, id: 31 },
      "no tiene unidades de regalo",
    ],
  ])("adds only the package when %s", async (_, stored, reason) => {
    await open();
    promotions = [stored];
    await addPackage("Cabina", "Photobooth");

    expect(alerts()).toContain(reason);
    await expectPriced({ lines: [[]], discounts: [] });
  });

  it("warns when the promotions cannot be checked", async () => {
    await open();
    vi.mocked(quoter.getQuotePromotions).mockRejectedValue(new Error("down"));
    await addPackage("Cabina", "Photobooth");

    expect(alerts()).toContain("No se aplicó la promoción de «Cabina»");
    await expectPriced({ lines: [[]], discounts: [] });
  });
});

describe("adding a second package", () => {
  it("asks before stacking a package promotion on a gift applied to an existing product", async () => {
    await open();
    click("Agregar Álbum");
    click("Aplicar Álbum de regalo");
    click("Bonificar el existente", await screen.findByRole("dialog"));
    await waitFor(() => expect(priced().lines[0].giftUnits).toBe(1));

    choose("Cabina");

    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain(
      "La venta ya incluye «Álbum de regalo»."
    );
    expect(screen.queryByRole("region", { name: "Photobooth" })).toBeNull();
    click("Agregar sin promoción", dialog);
    await expectPriced({ lines: [[], []], discounts: [] });
    expect(priced().lines[0].giftUnits).toBe(1);
  });

  it("applies the next promotion without asking when the gift has zero units", async () => {
    await open();
    await addPackage("Recuerdo", "Álbum");
    fireEvent.change(
      within(line("Álbum")).getByLabelText("Unidades de regalo"),
      {
        target: { value: "0" },
      }
    );
    await waitFor(() => expect(priced().lines[1].giftUnits).toBe(0));

    await addPackage("Cabina", "Photobooth");

    expect(screen.queryByRole("dialog")).toBeNull();
    await expectPriced({ lines: [[], [], [percent]], discounts: [] });
    expect(priced().lines[1].giftUnits).toBe(0);
  });

  it("keeps lines, adjustments and promotions, and allows loose products", async () => {
    templates = [
      template(1, "Cabina", [booth], 31),
      template(5, "Barra", [glitter]),
    ];
    await open();
    await addPackage("Cabina", "Photobooth");

    await addPackage("Barra", "Glitter Bar");
    click("Agregar Álbum");

    expect(screen.queryByRole("dialog")).toBeNull();
    await expectPriced({ lines: [[percent], [], []], discounts: [] });
  });

  it("adds a package once when the button is tapped twice", async () => {
    await open();
    choose("Cabina");
    choose("Cabina");

    await screen.findByRole("region", { name: "Photobooth" });
    expect(screen.getAllByRole("region", { name: "Photobooth" })).toHaveLength(
      1
    );
  });

  const second = async () => {
    await open();
    await addPackage("Cabina", "Photobooth");
    choose("Brillos");
    return screen.findByRole("dialog");
  };

  it("asks before adding a second promotion", async () => {
    const dialog = await second();

    expect(dialog.textContent).toContain(
      "Este paquete también tiene promoción"
    );
    expect(dialog.textContent).toContain(
      "La venta ya incluye «10% Photobooth». Brillos trae «$500 de descuento»."
    );
    expect(screen.queryByRole("region", { name: "Glitter Bar" })).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: "Cancelar" })
    ).toBeNull();
  });

  it.each([
    ["Agregar con promoción", [amount]],
    ["Agregar sin promoción", []],
  ])("«%s» adds the package", async (button, discounts) => {
    click(button, await second());

    await expectPriced({ lines: [[percent], []], discounts });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("adds nothing when the question is closed", async () => {
    click("Close", await second());

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByRole("region", { name: "Glitter Bar" })).toBeNull();
  });

  it("names a gift the sale already has", async () => {
    await open();
    await addPackage("Recuerdo", "Álbum");
    choose("Cabina");

    expect((await screen.findByRole("dialog")).textContent).toContain(
      "La venta ya incluye «Álbum de regalo»."
    );
  });

  it("does not let «Actualizar plantilla» overwrite a package with the sum", async () => {
    await open(false);
    await addPackage("Cabina", "Photobooth");
    await addPackage("Brillos", "Glitter Bar");

    expect(
      screen.queryByRole("button", { name: "Actualizar plantilla" })
    ).toBeNull();
  });
});

describe("collapsible packages", () => {
  const packagesButton = () => screen.getByRole("button", { name: "Paquetes" });
  const cards = () => screen.queryByRole("region", { name: "Paquetes" });

  it("can be collapsed and expanded again in the cotizador", async () => {
    await open(false);
    expect(packagesButton().getAttribute("aria-expanded")).toBe("true");
    expect(cards()).not.toBeNull();

    fireEvent.click(packagesButton());
    expect(packagesButton().getAttribute("aria-expanded")).toBe("false");
    expect(cards()).toBeNull();

    fireEvent.click(packagesButton());
    expect(packagesButton().getAttribute("aria-expanded")).toBe("true");
    expect(cards()).not.toBeNull();
  });

  it("keeps the sale when the packages are collapsed", async () => {
    await open(false);
    await addPackage("Cabina", "Photobooth");

    fireEvent.click(packagesButton());

    line("Photobooth");
  });

  it("are always shown at the expo", async () => {
    await open(true);

    expect(screen.queryByRole("button", { name: "Paquetes" })).toBeNull();
    expect(cards()).not.toBeNull();
  });

  it("are always shown while building templates", async () => {
    render(<QuoteBuilder products={[booth]} services={[]} authoring />);
    await screen.findByRole("button", { name: packageName("Cabina") });

    expect(screen.queryByRole("button", { name: "Paquetes" })).toBeNull();
  });
});
