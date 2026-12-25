// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../../../api/services/catalogService";
import type { CatalogService } from "../types";
import { CatalogServicesPage } from "./CatalogServicesPage";

vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../../../api/services/catalogService");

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

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const row = (name: string) => screen.getByText(name).closest("tr") as HTMLElement;

describe("CatalogServicesPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    sessionStorage.clear();
    vi.mocked(api.getCatalogServices).mockResolvedValue([glitterBar]);
    vi.mocked(api.updateCatalogService).mockResolvedValue(glitterBar);
  });

  const isChecked = (label: string) => (screen.getByLabelText(label) as HTMLInputElement).checked;
  const check = (label: string) => fireEvent.click(screen.getByLabelText(label));
  const edit = async () => {
    await screen.findByText(glitterBar.name);
    click("Editar");
    await waitFor(() => expect(isChecked("Entrega a adultos")).toBe(true));
  };

  it("shows what each service includes without opening products", async () => {
    render(<CatalogServicesPage />);
    await screen.findByText(glitterBar.name);

    const contents = within(row(glitterBar.name)).getAllByRole("listitem");
    expect(contents.map((item) => item.textContent)).toEqual([
      "20 × Tatuajes temporales",
      "1 × Glitter cosmético",
      "1 persona atendiendo",
    ]);
    expect(within(row(glitterBar.name)).getByText("Disponible")).toBeTruthy();
  });

  it("distinguishes why a service cannot be sold and keeps it editable", async () => {
    vi.mocked(api.getCatalogServices).mockResolvedValue([
      {
        ...glitterBar,
        availableForSale: false,
        unavailableReasons: ["INACTIVE_PRODUCT"],
        components: [
          { id: 1, productId: 3, quantity: 2, text: null, product: retired },
        ],
      },
    ]);
    render(<CatalogServicesPage />);
    await screen.findByText(glitterBar.name);

    const scope = within(row(glitterBar.name));
    expect(scope.getByText("No disponible: incluye un producto desactivado")).toBeTruthy();
    expect(scope.getByRole("listitem").textContent).toBe("2 × Stickers (desactivado)");
    expect(scope.getByRole("link", { name: "Editar" }).getAttribute("href")).toBe("/catalog-services/7");
  });

  it("deactivates a service without deleting it", async () => {
    render(<CatalogServicesPage />);
    await screen.findByText(glitterBar.name);

    click("Desactivar");

    await waitFor(() =>
      expect(api.updateCatalogService).toHaveBeenCalledWith(7, { active: false })
    );
  });

  it("links to the page that creates a service", async () => {
    render(<CatalogServicesPage />);
    await screen.findByText(glitterBar.name);

    expect(screen.queryByLabelText("Nombre")).toBeNull();
    expect(screen.getByRole("link", { name: "Nuevo servicio" }).getAttribute("href")).toBe(
      "/catalog-services/nuevo"
    );
  });

  it("keeps the search when coming back", async () => {
    const { unmount } = render(<CatalogServicesPage />);
    await screen.findByText(glitterBar.name);
    fireEvent.change(screen.getByLabelText("Buscar servicio"), { target: { value: "zzz" } });
    unmount();

    render(<CatalogServicesPage />);
    expect(await screen.findByText("Ningún resultado coincide con la búsqueda.")).toBeTruthy();
  });
});
