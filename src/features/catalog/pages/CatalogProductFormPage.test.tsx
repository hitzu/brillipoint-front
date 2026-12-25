// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../../../api/services/catalogService";
import * as rules from "../../../api/services/operationalRulesService";
import { CatalogProductFormPage } from "./CatalogProductFormPage";

const push = vi.fn();
vi.mock("next/router", () => ({ useRouter: () => ({ push }) }));
vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../../../api/services/catalogService");
vi.mock("../../../api/services/operationalRulesService");

const tattoos = {
  id: 1,
  name: "Tatuajes temporales",
  description: "Hipoalergénicos",
  suggestedPrice: 250,
  active: true,
};

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("CatalogProductFormPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(api.getCatalogProduct).mockResolvedValue(tattoos);
    vi.mocked(api.createCatalogProduct).mockResolvedValue(tattoos);
    vi.mocked(api.updateCatalogProduct).mockResolvedValue(tattoos);
  });

  it("registers a product without asking for a brand and returns to the list", async () => {
    render(<CatalogProductFormPage id={null} />);

    expect(screen.queryByLabelText(/marca/i)).toBeNull();
    fill("Nombre", "  Fotollaveros  ");
    fill("Descripción", "Con foto");
    fireEvent.click(screen.getByRole("button", { name: "Crear producto" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/catalog-products"));
    expect(api.createCatalogProduct).toHaveBeenCalledWith({
      name: "Fotollaveros",
      description: "Con foto",
      suggestedPrice: null,
    });
  });

  it("edits the product of the address keeping its suggested price", async () => {
    render(<CatalogProductFormPage id={1} />);
    await screen.findByLabelText("Descripción");

    fill("Descripción", "Nueva descripción");
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/catalog-products"));
    expect(api.getCatalogProduct).toHaveBeenCalledWith(1);
    expect(api.updateCatalogProduct).toHaveBeenCalledWith(1, {
      name: tattoos.name,
      description: "Nueva descripción",
      suggestedPrice: 250,
    });
  });

  it("keeps the typed data when saving fails", async () => {
    vi.mocked(api.createCatalogProduct).mockRejectedValue(new Error("boom"));
    render(<CatalogProductFormPage id={null} />);

    fill("Nombre", "Fotollaveros");
    fill("Descripción", "Con foto");
    fireEvent.click(screen.getByRole("button", { name: "Crear producto" }));

    expect(await screen.findByText("No se pudo guardar el producto.")).toBeTruthy();
    expect((screen.getByLabelText("Nombre") as HTMLInputElement).value).toBe("Fotollaveros");
    expect(push).not.toHaveBeenCalled();
  });

  it.each([1, null])("shows no sign of rules in the form of %s", async (id) => {
    const { container } = render(<CatalogProductFormPage id={id} />);
    await screen.findByLabelText("Nombre");

    expect(container.textContent).not.toMatch(/regla/i);
    Object.values(rules).forEach((call) => expect(call).not.toHaveBeenCalled());
  });

  it("cancels back to the list", () => {
    render(<CatalogProductFormPage id={null} />);
    expect(screen.getByRole("link", { name: "Cancelar" }).getAttribute("href")).toBe(
      "/catalog-products"
    );
  });
});
