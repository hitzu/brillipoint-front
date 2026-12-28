// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../../../api/services/operationalRulesService";
import { category } from "../testData";
import { RuleCategoriesPage } from "./RuleCategoriesPage";

vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../../../api/services/operationalRulesService");

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("RuleCategoriesPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(api.getRuleCategories).mockResolvedValue([category]);
  });

  it("creates, renames and deactivates categories", async () => {
    render(<RuleCategoriesPage />);
    await screen.findByText("Seguridad");

    fill("Nombre", "Montaje");
    click("Crear categoría");
    await waitFor(() => expect(api.createRuleCategory).toHaveBeenCalledWith({ name: "Montaje" }));

    click("Editar");
    fill("Nombre", "Seguridad y trato");
    click("Guardar cambios");
    await waitFor(() =>
      expect(api.updateRuleCategory).toHaveBeenCalledWith(1, { name: "Seguridad y trato" })
    );

    click("Desactivar");
    await waitFor(() =>
      expect(api.updateRuleCategory).toHaveBeenCalledWith(1, { active: false })
    );
  });

  describe("order", () => {
    const payments = { id: 2, name: "Pagos", active: true, sortOrder: 2 };
    const setup = { id: 3, name: "Montaje", active: false, sortOrder: 3 };
    const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
    const names = () =>
      screen.getAllByRole("row").map((row) => row.querySelector("td")?.textContent);

    beforeEach(() => {
      vi.mocked(api.getRuleCategories).mockResolvedValue([category, payments, setup]);
    });

    it("moves a category up or down and saves the whole list", async () => {
      vi.mocked(api.getRuleCategories)
        .mockResolvedValueOnce([category, payments, setup])
        .mockResolvedValue([payments, category, setup]);
      render(<RuleCategoriesPage />);
      await screen.findByText("Pagos");

      click("Subir Pagos");

      await waitFor(() => expect(names()).toEqual(["Pagos", "Seguridad", "Montaje (desactivada)"]));
      expect(api.setRuleCategoryOrder).toHaveBeenCalledWith([2, 1, 3]);
      expect(screen.getByText(/cotizaciones y los contratos ya enviados/)).toBeTruthy();

      click("Bajar Seguridad");
      await waitFor(() => expect(api.setRuleCategoryOrder).toHaveBeenLastCalledWith([2, 3, 1]));
    });

    it("cannot move the first one up or the last one down", async () => {
      render(<RuleCategoriesPage />);
      await screen.findByText("Pagos");

      expect(button("Subir Seguridad").disabled).toBe(true);
      expect(button("Bajar Montaje").disabled).toBe(true);
      expect(button("Bajar Seguridad").disabled).toBe(false);
    });

    it("ignores another move while one is being saved", async () => {
      vi.mocked(api.setRuleCategoryOrder).mockReturnValue(new Promise(() => {}));
      render(<RuleCategoriesPage />);
      await screen.findByText("Pagos");

      click("Subir Pagos");
      click("Bajar Pagos");

      expect(api.setRuleCategoryOrder).toHaveBeenCalledTimes(1);
    });

    it("reports a failed move and loads the saved order again", async () => {
      vi.mocked(api.setRuleCategoryOrder).mockRejectedValue(new Error("boom"));
      render(<RuleCategoriesPage />);
      await screen.findByText("Pagos");

      click("Subir Pagos");

      expect(await screen.findByText("No se pudo guardar el orden.")).toBeTruthy();
      await waitFor(() => expect(api.getRuleCategories).toHaveBeenCalledTimes(2));
      expect(screen.queryByText(/ya enviados/)).toBeNull();
    });
  });

  it("starts empty", async () => {
    vi.mocked(api.getRuleCategories).mockResolvedValue([]);
    render(<RuleCategoriesPage />);

    expect(await screen.findByText("Aún no hay categorías.")).toBeTruthy();
  });
});
