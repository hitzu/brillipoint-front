// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../../../api/services/operationalRulesService";
import { adults, group, space } from "../testData";
import { RuleGroupFormPage } from "./RuleGroupFormPage";

const push = vi.fn();
vi.mock("next/router", () => ({ useRouter: () => ({ push }) }));
vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../../../api/services/operationalRulesService");

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const check = (label: string) => fireEvent.click(screen.getByLabelText(label));

describe("RuleGroupFormPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.location.hash = "";
    vi.mocked(api.getRuleGroup).mockResolvedValue({ ...group, ruleIds: [1] });
    vi.mocked(api.getOperationalRules).mockResolvedValue([adults, space]);
  });

  it("creates a group of existing rules and returns to the list", async () => {
    render(<RuleGroupFormPage id={null} />);
    await screen.findByLabelText("Espacio techado");

    fill("Nombre", " Nuevo grupo ");
    check("Espacio techado");
    click("Crear grupo");

    await waitFor(() => expect(push).toHaveBeenCalledWith("/rule-groups"));
    expect(api.createRuleGroup).toHaveBeenCalledWith({ name: "Nuevo grupo", ruleIds: [2] });
  });

  it("edits the group of the address", async () => {
    render(<RuleGroupFormPage id={4} />);
    await screen.findByLabelText("Espacio techado");

    expect((screen.getByLabelText("Nombre") as HTMLInputElement).value).toBe("Barras");
    expect((screen.getByLabelText(adults.title) as HTMLInputElement).checked).toBe(true);
    expect(document.activeElement).toBe(document.body);
    check("Espacio techado");
    click("Guardar cambios");

    await waitFor(() => expect(push).toHaveBeenCalledWith("/rule-groups"));
    expect(api.updateRuleGroup).toHaveBeenCalledWith(4, { name: "Barras", ruleIds: [1, 2] });
  });

  it("groups the rule choices under their category", async () => {
    vi.mocked(api.getOperationalRules).mockResolvedValue([
      adults,
      { ...space, category: { id: 2, name: "Logística", active: true, sortOrder: 2 } },
    ]);
    render(<RuleGroupFormPage id={null} />);

    const section = await screen.findByRole("group", { name: "Logística" });
    expect(within(section).getByLabelText("Espacio techado")).toBeTruthy();
    expect(within(screen.getByRole("group", { name: "Seguridad" })).getByLabelText(adults.title)).toBeTruthy();
  });

  it("focuses the rule selection when opened from «Agregar reglas»", async () => {
    window.location.hash = "#reglas";
    render(<RuleGroupFormPage id={4} />);
    await screen.findByLabelText("Espacio techado");

    expect(document.activeElement).toBe(screen.getByRole("group", { name: "Reglas" }));
  });

  it("keeps the typed data when saving fails", async () => {
    vi.mocked(api.createRuleGroup).mockRejectedValue(new Error("boom"));
    render(<RuleGroupFormPage id={null} />);
    fill("Nombre", "Nuevo grupo");
    click("Crear grupo");

    await screen.findByText("No se pudo guardar el grupo.");
    expect((screen.getByLabelText("Nombre") as HTMLInputElement).value).toBe("Nuevo grupo");
    expect((screen.getByRole("button", { name: "Crear grupo" }) as HTMLButtonElement).disabled).toBe(false);
    expect(push).not.toHaveBeenCalled();
  });
});
