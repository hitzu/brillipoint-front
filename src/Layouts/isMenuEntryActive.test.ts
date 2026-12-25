import { describe, expect, it } from "vitest";
import { isMenuEntryActive } from "./isMenuEntryActive";
import { menuItems } from "./MenuData";

const activeAt = (path: string) =>
  menuItems
    .flatMap((item): { label: string; link: string }[] => item.submenu)
    .filter((entry) => isMenuEntryActive(entry, path))
    .map((entry) => entry.label);

describe("isMenuEntryActive", () => {
  it.each([
    ["/catalog-products", "Productos"],
    ["/catalog-services", "Servicios"],
    ["/operational-rules", "Reglas"],
    ["/rule-groups", "Grupos de reglas"],
    ["/cotizador/promociones", "Promociones"],
  ])("keeps %s highlighted while creating and editing", (link, label) => {
    expect(activeAt(link)).toEqual([label]);
    expect(activeAt(`${link}/nuevo`)).toEqual([label]);
    expect(activeAt(`${link}/[id]`)).toEqual([label]);
  });

  it("does not highlight Nueva cotización on other quoter pages", () => {
    expect(activeAt("/cotizador")).toEqual(["Nueva cotización"]);
    expect(activeAt("/cotizador/[id]")).toEqual([]);
  });
});
