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
import type {
  QuoterPromotion,
  QuoteTemplate,
  QuoteTemplateItem,
} from "../types";
import { CotizadorPage } from "./CotizadorPage";
import { TemplatesPage } from "./TemplatesPage";

vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../../../api/services/catalogService");
vi.mock("../../../api/services/quoterService");

const product = (id: number, name: string, suggestedPrice: number) => ({
  id,
  name,
  description: name,
  suggestedPrice,
  active: true,
});
const tattoos = product(1, "Tatuajes", 250);
const album = product(2, "Álbum", 250);

const photobooth: CatalogService = {
  id: 7,
  name: "Photobooth",
  description: "Cabina",
  suggestedPrice: 3200,
  active: true,
  availableForSale: true,
  unavailableReasons: [],
  components: [
    { id: 1, productId: 1, quantity: 20, text: null, product: tattoos },
  ],
};

const serviceItem = (
  patch: Partial<QuoteTemplateItem> = {}
): QuoteTemplateItem => ({
  productId: null,
  serviceId: 7,
  quantity: 1,
  components: null,
  product: null,
  service: photobooth,
  unavailableReasons: [],
  ...patch,
});
const albumItem: QuoteTemplateItem = {
  productId: 2,
  serviceId: null,
  quantity: 3,
  components: null,
  product: album,
  service: null,
  unavailableReasons: [],
};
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
const freeAlbum = promotion({
  id: 32,
  name: "Álbum de regalo",
  type: "gift",
  value: null,
  giftProductId: 2,
  giftProduct: album,
});
const retired = promotion({ id: 33, name: "Verano", active: false });
const noExpo = { expoPromotionId: null, expoGiftUnits: null };
const wedding: QuoteTemplate = {
  id: 5,
  ...noExpo,
  name: "Boda",
  active: true,
  items: [
    serviceItem({
      components: [
        { productId: null, quantity: null, text: "2 horas", product: null },
      ],
    }),
    albumItem,
  ],
};
const oldOne: QuoteTemplate = {
  id: 6,
  ...noExpo,
  name: "Vieja",
  active: false,
  items: [],
};
const blockedTemplate: QuoteTemplate = {
  id: 8,
  ...noExpo,
  name: "XV",
  active: true,
  items: [serviceItem({ unavailableReasons: ["INACTIVE_PRODUCT"] }), albumItem],
};

const click = (name: string | RegExp, scope: HTMLElement = document.body) =>
  fireEvent.click(within(scope).getByRole("button", { name }));
/** The catalogue only shows what is searched. */
const addItem = (name: string, action = "Agregar") => {
  fireEvent.change(screen.getByLabelText("Buscar producto o servicio"), {
    target: { value: name },
  });
  click(`${action} ${name}`);
};
const type = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });

const open = async () => {
  render(<CotizadorPage />);
  await screen.findByRole("button", { name: /^Boda/ });
};
const openTemplates = async () => {
  render(<TemplatesPage />);
  await screen.findByRole("button", { name: /^Boda/ });
};
const load = async (id: number, shown: "dialog" | "region" = "region") => {
  click(
    new RegExp(`^${id === wedding.id ? wedding.name : blockedTemplate.name}`),
    screen.getByRole("region", { name: "Paquetes" })
  );
  if (shown === "dialog") await screen.findByRole("dialog");
  else await screen.findByRole("region", { name: "Photobooth" });
};

describe("CotizadorPage templates", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(catalog.getCatalogProducts).mockResolvedValue([tattoos, album]);
    vi.mocked(catalog.getCatalogServices).mockResolvedValue([photobooth]);
    vi.mocked(quoter.getQuotePromotions).mockResolvedValue([]);
    vi.mocked(quoter.getQuoteTemplates).mockResolvedValue([
      wedding,
      oldOne,
      blockedTemplate,
    ]);
    vi.mocked(quoter.getQuoteTemplate).mockImplementation(async (id) =>
      [wedding, blockedTemplate].find((template) => template.id === id)!
    );
    vi.mocked(quoter.createQuoteTemplate).mockResolvedValue(wedding);
    vi.mocked(quoter.updateQuoteTemplate).mockResolvedValue(wedding);
    vi.mocked(quoter.deleteQuoteTemplate).mockResolvedValue(undefined);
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

  it("cannot build a template from the quoting screen", async () => {
    await open();

    expect(
      screen.queryByRole("button", { name: "Armar plantilla" })
    ).toBeNull();
    expect(screen.queryByLabelText("Nombre de la plantilla")).toBeNull();
    expect(
      screen.queryByRole("region", { name: "Plantillas guardadas" })
    ).toBeNull();
  });

  it("hides negotiation while building a template on its own page", async () => {
    await openTemplates();
    addItem("Photobooth", "Agregar");

    expect(screen.queryByRole("region", { name: "Resumen" })).toBeNull();
    const card = screen.getByRole("region", { name: "Photobooth" });
    for (const label of [
      "Precio de venta",
      "Unidades de regalo",
      "Descuento al concepto",
    ]) {
      expect(within(card).queryByLabelText(label)).toBeNull();
    }
    within(card).getByLabelText("Cantidad");
    within(card).getByRole("button", { name: "Editar lo incluido" });
  });

  it("saves a new template without prices, keeping only customized contents", async () => {
    await openTemplates();
    addItem("Photobooth", "Agregar");
    addItem("Álbum", "Agregar");
    type(
      within(screen.getByRole("region", { name: "Álbum" })).getByLabelText(
        "Cantidad"
      ),
      "50"
    );
    type(screen.getByLabelText("Nombre de la plantilla"), "Graduación");
    click("Guardar como nueva");

    await waitFor(() =>
      expect(quoter.createQuoteTemplate).toHaveBeenCalledWith({
        name: "Graduación",
        ...noExpo,
        items: [
          { serviceId: 7, quantity: 1 },
          { productId: 2, quantity: 50 },
        ],
      })
    );
    await screen.findByText("Plantilla guardada.");
  });

  it("loads a template at current prices with its custom contents", async () => {
    await open();
    await load(5);

    const card = screen.getByRole("region", { name: "Photobooth" });
    expect(
      (within(card).getByLabelText("Precio de venta") as HTMLInputElement).value
    ).toBe("3200");
    within(card).getByRole("list", { name: "Incluido sin cargo" });
    click("Editar lo incluido", card);
    within(card).getByDisplayValue("2 horas");
    expect(
      (
        within(screen.getByRole("region", { name: "Álbum" })).getByLabelText(
          "Cantidad"
        ) as HTMLInputElement
      ).value
    ).toBe("3");
    expect(screen.queryByRole("button", { name: /^Vieja/ })).toBeNull();
  });

  it("asks before replacing a template that already has items", async () => {
    await openTemplates();
    addItem("Álbum", "Agregar");
    await load(5, "dialog");

    const dialog = screen.getByRole("dialog");
    expect(screen.queryByRole("region", { name: "Photobooth" })).toBeNull();
    click("Reemplazar", dialog);
    screen.getByRole("region", { name: "Photobooth" });
  });

  it("names the template before overwriting it and keeps custom contents", async () => {
    await openTemplates();
    await load(5);
    click("Actualizar plantilla");

    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("«Boda»");
    expect(quoter.updateQuoteTemplate).not.toHaveBeenCalled();
    click("Sobrescribir", dialog);

    await waitFor(() =>
      expect(quoter.updateQuoteTemplate).toHaveBeenCalledWith(5, {
        name: "Boda",
        ...noExpo,
        items: [
          { serviceId: 7, quantity: 1, components: [{ text: "2 horas" }] },
          { productId: 2, quantity: 3 },
        ],
      })
    );
  });

  it("warns about a blocked item and leaves it out of the sale", async () => {
    await open();
    await load(8);

    screen.getByText("No se pueden vender: Photobooth.");
    const card = screen.getByRole("region", { name: "Photobooth" });
    within(card).getByText("Tiene un producto incluido desactivado.", {
      exact: false,
    });
    await waitFor(() => expect(quoter.calculateQuote).toHaveBeenCalled());
    expect(
      vi.mocked(quoter.calculateQuote).mock.calls.at(-1)?.[0].lines
    ).toHaveLength(1);
    expect(quoter.updateQuoteTemplate).not.toHaveBeenCalled();
  });

  it("keeps a blocked item in the template when it is updated", async () => {
    await openTemplates();
    await load(8);

    click("Actualizar plantilla");
    click("Sobrescribir", screen.getByRole("dialog"));
    await waitFor(() =>
      expect(
        vi.mocked(quoter.updateQuoteTemplate).mock.calls[0][1].items
      ).toHaveLength(2)
    );
  });

  it("renames, deactivates and reactivates templates from the list", async () => {
    await openTemplates();
    const list = screen.getByRole("region", { name: "Plantillas guardadas" });

    click("Renombrar Boda", list);
    type(within(list).getByLabelText("Nuevo nombre de Boda"), "Boda 2027");
    click("Guardar nombre", list);
    await waitFor(() =>
      expect(quoter.updateQuoteTemplate).toHaveBeenCalledWith(5, {
        name: "Boda 2027",
      })
    );

    click("Desactivar Boda", list);
    await waitFor(() =>
      expect(quoter.updateQuoteTemplate).toHaveBeenCalledWith(5, {
        active: false,
      })
    );
    click("Reactivar Vieja", list);
    await waitFor(() =>
      expect(quoter.updateQuoteTemplate).toHaveBeenCalledWith(6, {
        active: true,
      })
    );
  });

  it("keeps a rename when the loaded template is then updated", async () => {
    let current = wedding;
    vi.mocked(quoter.getQuoteTemplates).mockImplementation(async () => [
      current,
    ]);
    vi.mocked(quoter.getQuoteTemplate).mockImplementation(async () => current);
    vi.mocked(quoter.updateQuoteTemplate).mockImplementation(
      async (_id, patch) => {
        current = { ...current, name: patch.name ?? current.name };
        return current;
      }
    );
    await openTemplates();
    await load(5);
    click("Renombrar Boda");
    type(screen.getByLabelText("Nuevo nombre de Boda"), "Boda premium");
    click("Guardar nombre");
    await screen.findByRole("button", { name: "Renombrar Boda premium" });
    click("Actualizar plantilla");
    click("Sobrescribir", screen.getByRole("dialog"));

    await waitFor(() =>
      expect(quoter.updateQuoteTemplate).toHaveBeenCalledTimes(2)
    );
    expect(vi.mocked(quoter.updateQuoteTemplate).mock.calls[1][1].name).toBe(
      "Boda premium"
    );
  });

  describe("deleting", () => {
    const list = () =>
      screen.getByRole("region", { name: "Plantillas guardadas" });

    it("asks first and says it cannot be undone", async () => {
      await openTemplates();

      click("Eliminar Boda", list());

      const dialog = screen.getByRole("dialog");
      expect(dialog.textContent).toContain("«Boda»");
      expect(dialog.textContent).toContain("no se puede deshacer");
      expect(quoter.deleteQuoteTemplate).not.toHaveBeenCalled();
    });

    it("keeps the template when the dialog is cancelled", async () => {
      await openTemplates();
      click("Eliminar Boda", list());

      click("Cancelar", screen.getByRole("dialog"));

      expect(screen.queryByRole("dialog")).toBeNull();
      expect(quoter.deleteQuoteTemplate).not.toHaveBeenCalled();
      within(list()).getByRole("button", { name: "Renombrar Boda" });
    });

    it("deletes an inactive template too and refreshes the list", async () => {
      vi.mocked(quoter.getQuoteTemplates)
        .mockResolvedValueOnce([wedding, oldOne])
        .mockResolvedValue([wedding]);
      await openTemplates();

      click("Eliminar Vieja", list());
      click("Sí, eliminar", screen.getByRole("dialog"));

      await waitFor(() =>
        expect(quoter.deleteQuoteTemplate).toHaveBeenCalledWith(6)
      );
      await waitFor(() =>
        expect(
          within(list()).queryByRole("button", { name: "Renombrar Vieja" })
        ).toBeNull()
      );
      within(list()).getByRole("button", { name: "Renombrar Boda" });
    });

    it("shows the error and keeps the template when it fails", async () => {
      vi.mocked(quoter.deleteQuoteTemplate).mockRejectedValue(new Error());
      await openTemplates();

      click("Eliminar Boda", list());
      click("Sí, eliminar", screen.getByRole("dialog"));

      await within(list()).findByText("No se pudo eliminar la plantilla.");
      within(list()).getByRole("button", { name: "Renombrar Boda" });
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  describe("«Promoción en Expo»", () => {
    const withTemplate = async (patch: Partial<QuoteTemplate> = {}) => {
      const template = { ...wedding, ...patch };
      vi.mocked(quoter.getQuotePromotions).mockResolvedValue([
        tenPercent,
        freeAlbum,
        retired,
      ]);
      vi.mocked(quoter.getQuoteTemplates).mockResolvedValue([template]);
      vi.mocked(quoter.getQuoteTemplate).mockResolvedValue(template);
      await openTemplates();
      await load(5);
    };
    const select = () =>
      screen.getByLabelText("Promoción en Expo") as HTMLSelectElement;
    const units = () => screen.queryByLabelText("Unidades de regalo en Expo");
    const overwrite = async () => {
      click("Actualizar plantilla");
      click("Sobrescribir", screen.getByRole("dialog"));
      await waitFor(() =>
        expect(quoter.updateQuoteTemplate).toHaveBeenCalled()
      );
      return vi.mocked(quoter.updateQuoteTemplate).mock.calls[0][1];
    };

    it("saves the chosen promotion, offering only active ones", async () => {
      await withTemplate();
      expect(screen.queryByRole("option", { name: /Verano/ })).toBeNull();

      type(select(), "31");

      expect(units()).toBeNull();
      expect(await overwrite()).toMatchObject({
        expoPromotionId: 31,
        expoGiftUnits: null,
      });
    });

    it("asks how many units a gift promotion gives", async () => {
      await withTemplate();

      type(select(), "32");

      const save = screen.getByRole("button", { name: "Guardar como nueva" });
      expect((save as HTMLButtonElement).disabled).toBe(true);
      type(units()!, "20");
      expect(await overwrite()).toMatchObject({
        expoPromotionId: 32,
        expoGiftUnits: 20,
      });
    });

    it("shows the stored gift and removes it", async () => {
      await withTemplate({ expoPromotionId: 32, expoGiftUnits: 5 });
      expect(select().value).toBe("32");
      expect((units() as HTMLInputElement).value).toBe("5");

      type(select(), "");

      expect(await overwrite()).toMatchObject(noExpo);
    });

    it("keeps showing a deactivated promotion until it is changed", async () => {
      await withTemplate({ expoPromotionId: 33 });

      expect(select().value).toBe("33");
      screen.getByRole("option", { name: "Verano (desactivada)" });
    });

    it("leaves the stored promotion alone when promotions fail to load", async () => {
      vi.mocked(quoter.getQuotePromotions).mockRejectedValue(new Error());
      const template = {
        ...wedding,
        expoPromotionId: 32,
        expoGiftUnits: 5,
      };
      vi.mocked(quoter.getQuoteTemplates).mockResolvedValue([template]);
      vi.mocked(quoter.getQuoteTemplate).mockResolvedValue(template);
      await openTemplates();
      await load(5);

      const payload = await overwrite();

      expect(payload).not.toHaveProperty("expoPromotionId");
      expect(payload).not.toHaveProperty("expoGiftUnits");
    });
  });
});
