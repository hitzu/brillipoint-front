// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as brands from "../../../api/services/brandService";
import * as catalog from "../../../api/services/catalogService";
import * as api from "../../../api/services/operationalRulesService";
import { adults, category, group, rule } from "../testData";
import { OperationalRuleFormPage } from "./OperationalRuleFormPage";

const push = vi.fn();
vi.mock("next/router", () => ({ useRouter: () => ({ push }) }));
vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../../../api/services/brandService");
vi.mock("../../../api/services/catalogService");
vi.mock("../../../api/services/operationalRulesService");

const SENT = "Este cambio también se verá en las cotizaciones y los contratos ya enviados.";

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const check = (label: string) => fireEvent.click(screen.getByLabelText(label));
const fillRequired = () => {
  fill("Título", "Entrega");
  fill("Contenido", "Solo a adultos");
  fill("Categoría", "1");
};
const open = async (id: number | null) => {
  render(<OperationalRuleFormPage id={id} />);
  await screen.findByLabelText("Título");
};

describe("OperationalRuleFormPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(api.getOperationalRule).mockResolvedValue(adults);
    vi.mocked(api.getRuleCategories).mockResolvedValue([category]);
    vi.mocked(api.getRuleGroups).mockResolvedValue([]);
    vi.mocked(api.createOperationalRule).mockResolvedValue(rule(9, "Entrega"));
    vi.mocked(brands.getBrands).mockResolvedValue([{ id: 5, name: "Lusso" }] as never);
    vi.mocked(catalog.getCatalogServices).mockResolvedValue([{ id: 7, name: "Glitter Bar" }] as never);
    vi.mocked(catalog.getCatalogProducts).mockResolvedValue([{ id: 1, name: "Fotollaveros" }] as never);
  });

  it("shares a specific rule across brands, services and products", async () => {
    await open(null);
    await screen.findByRole("option", { name: "Seguridad" });
    fillRequired();

    check("Lusso");
    check("Glitter Bar");
    check("Fotollaveros");
    click("Crear regla");

    await waitFor(() =>
      expect(api.createOperationalRule).toHaveBeenCalledWith({
        title: "Entrega",
        content: "Solo a adultos",
        example: null,
        summary: null,
        categoryId: 1,
        modality: "specific",
        brandIds: [5],
        serviceIds: [7],
        productIds: [1],
      })
    );
  });

  it("sends a global rule without assignments, with optional texts", async () => {
    await open(null);
    await screen.findByRole("option", { name: "Seguridad" });
    fillRequired();
    check("Lusso");
    fill("Alcance", "global");
    fill("Ejemplo (opcional)", "Un ejemplo");
    fill("En pocas palabras (opcional)", "Adultos");
    expect(screen.queryByLabelText("Lusso")).toBeNull();
    click("Crear regla");

    await waitFor(() =>
      expect(api.createOperationalRule).toHaveBeenCalledWith(
        expect.objectContaining({
          example: "Un ejemplo",
          summary: "Adultos",
          modality: "global",
          brandIds: [],
          serviceIds: [],
          productIds: [],
        })
      )
    );
  });

  it("requires an assignment for a specific rule", async () => {
    await open(null);
    await screen.findByRole("option", { name: "Seguridad" });
    fillRequired();
    click("Crear regla");

    expect(await screen.findByText("Elige al menos una marca, servicio o producto.")).toBeTruthy();
    expect(api.createOperationalRule).not.toHaveBeenCalled();
  });

  it("edits the rule of the address without losing assignments", async () => {
    await open(1);
    fill("Contenido", "Texto nuevo");
    click("Guardar cambios");

    await waitFor(() => expect(push).toHaveBeenCalledWith("/operational-rules"));
    expect(api.updateOperationalRule).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ content: "Texto nuevo", productIds: [1] })
    );
  });

  it("warns when a change also reaches what was already sent", async () => {
    await open(1);
    await screen.findByRole("option", { name: "Seguridad" });
    expect(screen.queryByText(SENT)).toBeNull();

    fill("Contenido", "Texto nuevo");
    expect(screen.getByText(SENT)).toBeTruthy();
    fill("Contenido", adults.content);
    expect(screen.queryByText(SENT)).toBeNull();

    check("Lusso");
    expect(screen.getByText(SENT)).toBeTruthy();
  });

  it("warns that a new rule reaches them once it applies somewhere", async () => {
    await open(null);
    expect(screen.queryByText(SENT)).toBeNull();
    check("Lusso");
    expect(screen.getByText(SENT)).toBeTruthy();
  });

  it("does not warn about a rule that is turned off", async () => {
    vi.mocked(api.getOperationalRule).mockResolvedValue({ ...adults, active: false });
    await open(1);
    fill("Contenido", "Texto nuevo");
    expect(screen.queryByText(SENT)).toBeNull();
  });

  it("shows the current category once the categories load, even when it is inactive", async () => {
    vi.mocked(api.getRuleCategories).mockResolvedValue([
      { ...category, active: false },
      { id: 2, name: "Retirada", active: false, sortOrder: 2 },
    ]);
    await open(1);
    await screen.findByRole("option", { name: "Seguridad" });
    expect((screen.getByLabelText("Categoría") as HTMLSelectElement).value).toBe("1");
    expect(screen.queryByRole("option", { name: "Retirada" })).toBeNull();
  });

  describe("groups of a rule", () => {
    const barras = { ...group, id: 4, name: "Barras", ruleIds: [1, 2] };
    const mesas = { id: 5, name: "Mesas", active: true, ruleIds: [7, 8] };
    let groups: (typeof barras)[];

    beforeEach(() => {
      groups = [barras, mesas];
      vi.mocked(api.getRuleGroups).mockImplementation(async () => groups);
    });

    it("preselects the current groups when editing", async () => {
      await open(1);
      await screen.findByLabelText("Barras");


      await waitFor(() =>
        expect((screen.getByLabelText("Barras") as HTMLInputElement).checked).toBe(true)
      );
      expect((screen.getByLabelText("Mesas") as HTMLInputElement).checked).toBe(false);
    });

    it("updates only the groups whose membership changed, keeping order and no duplicates", async () => {
      groups = [barras, mesas, { id: 6, name: "Extra", active: true, ruleIds: [1] }];
      await open(1);
      await screen.findByLabelText("Barras");

      await waitFor(() =>
        expect((screen.getByLabelText("Barras") as HTMLInputElement).checked).toBe(true)
      );
      check("Barras");
      check("Mesas");
      check("Extra");
      click("Guardar cambios");

      await waitFor(() => expect(api.updateRuleGroup).toHaveBeenCalledTimes(3));
      expect(api.updateRuleGroup).toHaveBeenCalledWith(4, { ruleIds: [2] });
      expect(api.updateRuleGroup).toHaveBeenCalledWith(5, { ruleIds: [7, 8, 1] });
      expect(api.updateRuleGroup).toHaveBeenCalledWith(6, { ruleIds: [] });
    });

    it("does not touch groups that already match", async () => {
      await open(1);
      await screen.findByLabelText("Barras");

      await waitFor(() =>
        expect((screen.getByLabelText("Barras") as HTMLInputElement).checked).toBe(true)
      );
      click("Guardar cambios");

      await waitFor(() => expect(api.updateOperationalRule).toHaveBeenCalled());
      expect(api.updateRuleGroup).not.toHaveBeenCalled();
    });

    it("adds a new rule to the chosen groups using its id", async () => {
      await open(null);
      await screen.findByLabelText("Mesas");
      await screen.findByRole("option", { name: "Seguridad" });
      fillRequired();
      check("Lusso");
      check("Mesas");
      click("Crear regla");

      await waitFor(() =>
        expect(api.updateRuleGroup).toHaveBeenCalledWith(5, { ruleIds: [7, 8, 9] })
      );
    });

    it("names the failed groups, keeps the selection and retries without creating twice", async () => {
      vi.mocked(api.updateRuleGroup).mockRejectedValueOnce(new Error("boom"));
      await open(null);
      await screen.findByLabelText("Mesas");
      await screen.findByRole("option", { name: "Seguridad" });
      fillRequired();
      check("Lusso");
      check("Mesas");
      click("Crear regla");

      const alert = await screen.findByText(/se guardó, pero no se pudieron actualizar/);
      expect(alert.textContent).toContain("Mesas");
      expect((screen.getByLabelText("Mesas") as HTMLInputElement).checked).toBe(true);

      groups = [barras, { ...mesas, ruleIds: [7, 8, 9] }];
      vi.mocked(api.updateRuleGroup).mockResolvedValue({} as never);
      click("Guardar cambios");

      await waitFor(() => expect(api.updateOperationalRule).toHaveBeenCalledWith(9, expect.anything()));
      expect(api.createOperationalRule).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(screen.queryByText(/se guardó, pero/)).toBeNull());
      expect(api.updateRuleGroup).toHaveBeenCalledTimes(1);
    });

    it("says there are no groups and links to the groups page", async () => {
      groups = [];
      await open(null);

      const link = await screen.findByRole("link", { name: "Crear grupos" });
      expect(link.getAttribute("href")).toBe("/rule-groups");
    });

    it("still saves the rule without touching groups when they fail to load", async () => {
      vi.mocked(api.getRuleGroups).mockRejectedValue(new Error("down"));
      await open(1);
      await screen.findByText(/No se pudieron cargar los grupos/);

      click("Guardar cambios");

      await waitFor(() => expect(api.updateOperationalRule).toHaveBeenCalled());
      expect(api.updateRuleGroup).not.toHaveBeenCalled();
    });
  });
});
