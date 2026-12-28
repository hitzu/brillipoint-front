// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as brands from "../../../api/services/brandService";
import * as catalog from "../../../api/services/catalogService";
import * as api from "../../../api/services/operationalRulesService";
import { adults, respect, rule } from "../testData";
import { OperationalRulesPage } from "./OperationalRulesPage";

vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../../../api/services/brandService");
vi.mock("../../../api/services/catalogService");
vi.mock("../../../api/services/operationalRulesService");

const SENT = "Este cambio también se verá en las cotizaciones y los contratos ya enviados.";

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const row = (name: string) => screen.getByText(name).closest("tr") as HTMLElement;

describe("OperationalRulesPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    sessionStorage.clear();
    vi.mocked(api.getOperationalRules).mockResolvedValue([adults, respect]);
    vi.mocked(brands.getBrands).mockResolvedValue([{ id: 5, name: "Lusso" }] as never);
    vi.mocked(catalog.getCatalogServices).mockResolvedValue([{ id: 7, name: "Glitter Bar" }] as never);
    vi.mocked(catalog.getCatalogProducts).mockResolvedValue([{ id: 1, name: "Fotollaveros" }] as never);
  });

  it.each([
    ["neither", null, null, []],
    ["only the example", "Caso", null, ["Ejemplo"]],
    ["only the summary", null, "Breve", ["En pocas palabras"]],
    ["both", "Caso", "Breve", ["Ejemplo", "En pocas palabras"]],
  ])("shows labels for %s", async (_name, example, summary, labels) => {
    vi.mocked(api.getOperationalRules).mockResolvedValue([rule(9, "Regla", { example, summary })]);
    render(<OperationalRulesPage />);
    await screen.findByText("Regla");

    const shown = ["Ejemplo", "En pocas palabras"].filter((label) =>
      within(row("Regla")).queryByText(`${label}:`)
    );
    expect(shown).toEqual(labels);
  });

  it("links to the pages that create and edit a rule, and says where each applies", async () => {
    render(<OperationalRulesPage />);
    await screen.findByText(adults.title);

    expect(screen.queryByLabelText("Título")).toBeNull();
    expect(screen.getByRole("link", { name: "Nueva regla" }).getAttribute("href")).toBe(
      "/operational-rules/nuevo"
    );
    expect(
      within(row(adults.title)).getByRole("link", { name: "Editar" }).getAttribute("href")
    ).toBe("/operational-rules/1");
    expect(await within(row(adults.title)).findByText("Fotollaveros")).toBeTruthy();
  });

  it("deactivates a rule", async () => {
    render(<OperationalRulesPage />);
    await screen.findByText(adults.title);

    fireEvent.click(within(row(adults.title)).getByRole("button", { name: "Desactivar" }));
    await waitFor(() =>
      expect(api.updateOperationalRule).toHaveBeenCalledWith(1, { active: false })
    );
    expect(await screen.findByText(SENT)).toBeTruthy();
  });

  describe("sections by category", () => {
    const logistica = { id: 2, name: "Logística", active: true, sortOrder: 2 };
    const armado = rule(10, "Armado temprano", { category: logistica });
    const carga = rule(11, "Zona de carga", { category: logistica });

    const sections = () => screen.getAllByRole("region").map((item) => item.getAttribute("aria-label"));

    beforeEach(() => {
      vi.mocked(api.getOperationalRules).mockResolvedValue([carga, adults, armado]);
    });

    it("groups rules under their category, ordered by category place and title", async () => {
      render(<OperationalRulesPage />);
      await screen.findByText(adults.title);

      expect(sections()).toEqual(["Seguridad", "Logística"]);
      const titles = within(screen.getByRole("region", { name: "Logística" }))
        .getAllByRole("row")
        .map((tr) => tr.querySelector(".fw-semibold")?.textContent);
      expect(titles).toEqual(["Armado temprano", "Zona de carga"]);
    });

    it("filters by category and by title ignoring accents and case, combined", async () => {
      render(<OperationalRulesPage />);
      await screen.findByText(adults.title);

      fill("Filtrar por categoría", "2");
      expect(sections()).toEqual(["Logística"]);

      fill("Buscar por título", "ÁRMADO");
      expect(screen.queryByText("Zona de carga")).toBeNull();
      expect(screen.getByText("Armado temprano")).toBeTruthy();

      fill("Filtrar por categoría", "1");
      expect(screen.getByText(/Ninguna regla coincide/)).toBeTruthy();
    });

    it("offers to clear the filters when nothing matches", async () => {
      render(<OperationalRulesPage />);
      await screen.findByText(adults.title);

      fill("Buscar por título", "zzz");
      expect(screen.getByText(/Ninguna regla coincide/)).toBeTruthy();
      click("Limpiar filtros");

      expect(sections()).toEqual(["Seguridad", "Logística"]);
      expect((screen.getByLabelText("Buscar por título") as HTMLInputElement).value).toBe("");
    });

    it("keeps deactivate working inside a section", async () => {
      render(<OperationalRulesPage />);
      await screen.findByText(adults.title);

      fireEvent.click(within(row("Armado temprano")).getByRole("button", { name: "Desactivar" }));
      await waitFor(() =>
        expect(api.updateOperationalRule).toHaveBeenCalledWith(10, { active: false })
      );
    });

    it("keeps the filters when coming back", async () => {
      const { unmount } = render(<OperationalRulesPage />);
      await screen.findByText(adults.title);
      fill("Filtrar por categoría", "2");
      fill("Buscar por título", "carga");
      unmount();

      render(<OperationalRulesPage />);
      expect(await screen.findByText("Zona de carga")).toBeTruthy();
      expect(sections()).toEqual(["Logística"]);
      expect(screen.queryByText("Armado temprano")).toBeNull();
    });
  });
});
