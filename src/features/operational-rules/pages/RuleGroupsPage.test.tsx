// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../../../api/services/operationalRulesService";
import { adults, group, space } from "../testData";
import { RuleGroupsPage } from "./RuleGroupsPage";

vi.mock("@common/BreadcrumbItem", () => ({ default: () => null }));
vi.mock("../../../api/services/operationalRulesService");

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("RuleGroupsPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    sessionStorage.clear();
    vi.mocked(api.getRuleGroups).mockResolvedValue([{ ...group, ruleIds: [1] }]);
    vi.mocked(api.getOperationalRules).mockResolvedValue([adults, space]);
  });

  it("links to the pages that create, edit and add rules", async () => {
    render(<RuleGroupsPage />);
    await screen.findByText(group.name);
    const href = (name: string) => screen.getByRole("link", { name }).getAttribute("href");

    expect(screen.queryByLabelText("Nombre")).toBeNull();
    expect(href("Nuevo grupo")).toBe("/rule-groups/nuevo");
    expect(href("Editar")).toBe("/rule-groups/4");
    expect(href("Agregar reglas")).toBe("/rule-groups/4#reglas");
  });

  it("deactivates a group", async () => {
    render(<RuleGroupsPage />);
    await screen.findByText(group.name);
    click("Desactivar");
    await waitFor(() => expect(api.updateRuleGroup).toHaveBeenCalledWith(4, { active: false }));
  });

  it("searches by name and keeps the search when coming back", async () => {
    const { unmount } = render(<RuleGroupsPage />);
    await screen.findByText(group.name);
    fill("Buscar grupo", "bárras");
    expect(screen.getByText(group.name)).toBeTruthy();
    fill("Buscar grupo", "zzz");
    unmount();

    render(<RuleGroupsPage />);
    expect(await screen.findByText("Ningún resultado coincide con la búsqueda.")).toBeTruthy();
  });
});
