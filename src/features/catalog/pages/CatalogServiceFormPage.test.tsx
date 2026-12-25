// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../../../api/services/catalogService";
import * as rules from "../../../api/services/operationalRulesService";
import type { CatalogService } from "../types";
import { CatalogServiceFormPage } from "./CatalogServiceFormPage";

const push = vi.fn();
vi.mock("next/router", () => ({ useRouter: () => ({ push }) }));
vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../../../api/services/catalogService");
vi.mock("../../../api/services/operationalRulesService");

const product = (id: number, name: string, active = true) => ({
  id,
  name,
  description: name,
  suggestedPrice: 100,
  active,
});
const tattoos = product(1, "Tatuajes temporales");
const glitter = product(2, "Glitter cosmético");
const retired = product(3, "Stickers", false);

const glitterBar: CatalogService = {
  id: 7,
  name: "Glitter Bar móvil — 30 minutos",
  description: "Barra móvil",
  suggestedPrice: 1500,
  active: true,
  availableForSale: true,
  unavailableReasons: [],
  components: [
    { id: 1, productId: 1, quantity: 20, text: null, product: tattoos },
    { id: 2, productId: 2, quantity: 1, text: null, product: glitter },
    { id: 3, productId: null, quantity: null, text: "1 persona atendiendo", product: null },
  ],
};

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const valueOf = (label: string) =>
  (screen.getByLabelText(label) as HTMLInputElement).value;

describe("CatalogServiceFormPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(api.getCatalogProducts).mockResolvedValue([tattoos, glitter, retired]);
    vi.mocked(api.getCatalogService).mockResolvedValue(glitterBar);
    vi.mocked(api.createCatalogService).mockResolvedValue(glitterBar);
    vi.mocked(api.updateCatalogService).mockResolvedValue(glitterBar);
  });

  const edit = async () => {
    render(<CatalogServiceFormPage id={7} />);
    await screen.findByLabelText("Detalle 1");
  };
  const create = async () => {
    render(<CatalogServiceFormPage id={null} />);
    await screen.findByRole("option", { name: "Tatuajes temporales" });
  };

  it.each([7, null])("shows no sign of rules in the form of %s", async (id) => {
    const { container } = render(<CatalogServiceFormPage id={id} />);
    await screen.findByRole("option", { name: "Tatuajes temporales" });
    await screen.findByRole("group", { name: "Detalles del servicio" });

    expect(container.textContent).not.toMatch(/regla/i);
    Object.values(rules).forEach((call) => expect(call).not.toHaveBeenCalled());
  });

  it("creates a service with products, quantities and a free text detail", async () => {
    await create();

    fill("Nombre", "Glitter Bar");
    fill("Descripción", "Barra");
    fill("Precio sugerido", "1500");
    fill("Producto a incluir", "1");
    click("Agregar producto");
    fill("Cantidad de Tatuajes temporales", "20");
    fill("Detalle descriptivo", "1 persona atendiendo");
    click("Agregar detalle");
    expect(valueOf("Precio sugerido")).toBe("1500");
    click("Crear servicio");

    await waitFor(() =>
      expect(api.createCatalogService).toHaveBeenCalledWith({
        name: "Glitter Bar",
        description: "Barra",
        suggestedPrice: 1500,
        components: [{ text: "1 persona atendiendo" }, { productId: 1, quantity: 20 }],
      })
    );
  });

  it("reopens a service with its links, quantities, text and price", async () => {
    await edit();
    expect(valueOf("Precio sugerido")).toBe("1500");
    expect(valueOf("Cantidad de Tatuajes temporales")).toBe("20");
    expect(valueOf("Detalle 1")).toBe("1 persona atendiendo");
    click("Quitar Glitter cosmético");
    expect(valueOf("Precio sugerido")).toBe("1500");
    click("Guardar cambios");

    await waitFor(() =>
      expect(api.updateCatalogService).toHaveBeenCalledWith(7, {
        name: glitterBar.name,
        description: "Barra móvil",
        suggestedPrice: 1500,
        components: [{ text: "1 persona atendiendo" }, { productId: 1, quantity: 20 }],
      })
    );
  });

  it("lists the details apart from the products, details first", async () => {
    await edit();
    const details = screen.getByRole("group", { name: "Detalles del servicio" });
    const products = screen.getByRole("group", { name: "Productos incluidos" });

    expect(details.compareDocumentPosition(products)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(within(details).getByLabelText("Detalle 1")).toBeTruthy();
    expect(within(details).getByLabelText("Detalle descriptivo")).toBeTruthy();
    expect(within(details).queryByLabelText("Producto a incluir")).toBeNull();
    expect(within(products).getByLabelText("Cantidad de Glitter cosmético")).toBeTruthy();
    expect(within(products).getByLabelText("Producto a incluir")).toBeTruthy();
    expect(within(products).queryByLabelText("Detalle 1")).toBeNull();
  });

  it("saves the details before the products, typed or added later", async () => {
    await edit();
    fill("Detalle descriptivo", "Back de decoración");
    click("Agregar detalle");
    expect(valueOf("Detalle 2")).toBe("Back de decoración");
    fill("Detalle descriptivo", "Galería digital");
    click("Guardar cambios");

    await waitFor(() =>
      expect(api.updateCatalogService).toHaveBeenCalledWith(
        7,
        expect.objectContaining({
          components: [
            { text: "1 persona atendiendo" },
            { text: "Back de decoración" },
            { text: "Galería digital" },
            { productId: 1, quantity: 20 },
            { productId: 2, quantity: 1 },
          ],
        })
      )
    );
  });

  it("does not offer inactive products as new inclusions", async () => {
    await create();

    const options = within(screen.getByLabelText("Producto a incluir")).getAllByRole("option");
    expect(options.map((option) => option.textContent)).not.toContain("Stickers");
  });

  it("rejects a non positive quantity", async () => {
    await edit();
    fill("Cantidad de Tatuajes temporales", "0");
    click("Guardar cambios");

    expect(
      await screen.findByText("Las cantidades deben ser números enteros mayores a cero.")
    ).toBeTruthy();
    expect(api.updateCatalogService).not.toHaveBeenCalled();
  });

  it("adds the typed detail on Enter instead of saving without it", async () => {
    await create();

    fill("Detalle descriptivo", "1 persona atendiendo");
    const notPrevented = fireEvent.keyDown(screen.getByLabelText("Detalle descriptivo"), {
      key: "Enter",
    });

    expect(notPrevented).toBe(false);
    expect(valueOf("Detalle 1")).toBe("1 persona atendiendo");
    expect(valueOf("Detalle descriptivo")).toBe("");
    expect(api.createCatalogService).not.toHaveBeenCalled();
  });

  it("splits a detail in two on Enter, each one its own option", async () => {
    await edit();
    const detail = screen.getByLabelText<HTMLInputElement>("Detalle 1");
    fill("Detalle 1", "el back, la galería digital");
    detail.setSelectionRange(8, 8);

    const notPrevented = fireEvent.keyDown(detail, { key: "Enter" });

    expect(notPrevented).toBe(false);
    expect(valueOf("Detalle 1")).toBe("el back,");
    expect(valueOf("Detalle 2")).toBe("la galería digital");
  });

  it("does not submit nor leave an empty detail on Enter at its end", async () => {
    await edit();
    const detail = screen.getByLabelText<HTMLInputElement>("Detalle 1");
    detail.setSelectionRange(detail.value.length, detail.value.length);

    expect(fireEvent.keyDown(detail, { key: "Enter" })).toBe(false);
    expect(screen.queryByLabelText("Detalle 2")).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByLabelText("Detalle descriptivo")
    );
  });

  it("turns each pasted line into its own detail", async () => {
    await create();
    fill("Nombre", "Cabina");
    fill("Descripción", "Cabina");

    fireEvent.paste(screen.getByLabelText("Detalle descriptivo"), {
      clipboardData: { getData: () => "El back\r\n\n Galería digital \n" },
    });
    expect(valueOf("Detalle descriptivo")).toBe("");
    click("Crear servicio");

    await waitFor(() =>
      expect(api.createCatalogService).toHaveBeenCalledWith(
        expect.objectContaining({
          components: [{ text: "El back" }, { text: "Galería digital" }],
        })
      )
    );
  });

  it("saves a detail that was typed but not added", async () => {
    await create();

    fill("Nombre", "Barra");
    fill("Descripción", "Barra móvil");
    fill("Detalle descriptivo", " 1 persona atendiendo ");
    click("Crear servicio");

    await waitFor(() =>
      expect(api.createCatalogService).toHaveBeenCalledWith(
        expect.objectContaining({ components: [{ text: "1 persona atendiendo" }] })
      )
    );
    await waitFor(() => expect(push).toHaveBeenCalledWith("/catalog-services"));
  });
});
