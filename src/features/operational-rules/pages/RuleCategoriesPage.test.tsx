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

  it("starts empty", async () => {
    vi.mocked(api.getRuleCategories).mockResolvedValue([]);
    render(<RuleCategoriesPage />);

    expect(await screen.findByText("Aún no hay categorías.")).toBeTruthy();
  });
});
