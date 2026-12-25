// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../../../api/services/catalogService";
import { CatalogProductsPage } from "./CatalogProductsPage";

vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../../../api/services/catalogService");

const tattoos = {
  id: 1,
  name: "Tatuajes temporales",
  description: "Hipoalergénicos",
  suggestedPrice: 250,
  active: true,
};
const glitter = {
  id: 2,
  name: "Glitter cosmético",
  description: "Biodegradable",
  suggestedPrice: null,
  active: false,
};

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const row = (name: string) => screen.getByText(name).closest("tr") as HTMLElement;

describe("CatalogProductsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    sessionStorage.clear();
    vi.mocked(api.getCatalogProducts).mockResolvedValue([tattoos, glitter]);
    vi.mocked(api.createCatalogProduct).mockResolvedValue(tattoos);
    vi.mocked(api.updateCatalogProduct).mockResolvedValue(tattoos);
  });

  it("says when the catalog is empty", async () => {
    vi.mocked(api.getCatalogProducts).mockResolvedValue([]);
    render(<CatalogProductsPage />);

    expect(await screen.findByText("Aún no hay productos.")).toBeTruthy();
  });

  it("finds a product by name ignoring accents", async () => {
    render(<CatalogProductsPage />);
    await screen.findByText(tattoos.name);

    fill("Buscar producto", "cosmetico");

    expect(screen.queryByText(tattoos.name)).toBeNull();
    expect(screen.getByText(glitter.name)).toBeTruthy();
  });

  it("deactivates and reactivates without deleting", async () => {
    render(<CatalogProductsPage />);
    await screen.findByText(tattoos.name);

    expect(within(row(glitter.name)).getByText("Desactivado")).toBeTruthy();
    fireEvent.click(within(row(tattoos.name)).getByRole("button", { name: "Desactivar" }));
    await waitFor(() =>
      expect(api.updateCatalogProduct).toHaveBeenCalledWith(1, { active: false })
    );
    fireEvent.click(within(row(glitter.name)).getByRole("button", { name: "Reactivar" }));
    await waitFor(() =>
      expect(api.updateCatalogProduct).toHaveBeenCalledWith(2, { active: true })
    );
  });

  it("links to the pages that create and edit a product", async () => {
    render(<CatalogProductsPage />);
    await screen.findByText(tattoos.name);

    expect(screen.queryByLabelText("Nombre")).toBeNull();
    expect(screen.getByRole("link", { name: "Nuevo producto" }).getAttribute("href")).toBe(
      "/catalog-products/nuevo"
    );
    expect(
      within(row(tattoos.name)).getByRole("link", { name: "Editar" }).getAttribute("href")
    ).toBe("/catalog-products/1");
  });

  it("keeps the search when coming back and says when nothing matches", async () => {
    const { unmount } = render(<CatalogProductsPage />);
    await screen.findByText(tattoos.name);
    fill("Buscar producto", "zzz");
    unmount();

    render(<CatalogProductsPage />);
    expect(await screen.findByText("Ningún resultado coincide con la búsqueda.")).toBeTruthy();
    expect((screen.getByLabelText("Buscar producto") as HTMLInputElement).value).toBe("zzz");
  });
});
