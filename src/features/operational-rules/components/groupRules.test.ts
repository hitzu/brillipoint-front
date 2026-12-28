import { describe, expect, it } from "vitest";
import { filterRules, groupByCategory, normalizeText } from "./groupRules";
import { rule } from "../testData";

const seguridad = { id: 1, name: "Seguridad", active: true, sortOrder: 2 };
const logistica = { id: 2, name: "Logística", active: true, sortOrder: 3 };
const acceso = { id: 3, name: "Acceso", active: false, sortOrder: 1 };

const rules = [
  rule(1, "Trato respetuoso", { category: seguridad }),
  rule(2, "Entrega a adultos", { category: logistica }),
  rule(3, "Armado temprano", { category: logistica }),
  rule(4, "Zona de carga", { category: acceso }),
];

describe("groupByCategory", () => {
  it("orders categories by their place and rules by title", () => {
    const grouped = groupByCategory(rules);

    expect(grouped.map((section) => section.name)).toEqual(["Acceso", "Seguridad", "Logística"]);
    expect(grouped[2].rules.map((item) => item.title)).toEqual([
      "Armado temprano",
      "Entrega a adultos",
    ]);
  });

  it("puts rules without a category last under «Sin categoría»", () => {
    const orphan = { ...rule(5, "Huérfana"), category: null } as never;
    const grouped = groupByCategory([orphan, ...rules]);

    expect(grouped.at(-1)?.name).toBe("Sin categoría");
    expect(grouped.at(-1)?.rules).toHaveLength(1);
  });
});

describe("filterRules", () => {
  it("matches titles ignoring accents and case", () => {
    expect(filterRules(rules, { categoryId: "", search: "LOGISTICA" })).toHaveLength(0);
    expect(filterRules(rules, { categoryId: "", search: "armado" }).map((r) => r.id)).toEqual([3]);
    expect(normalizeText("Éntrega")).toBe("entrega");
  });

  it("combines category and search", () => {
    const result = filterRules(rules, { categoryId: "2", search: "adultos" });

    expect(result.map((item) => item.id)).toEqual([2]);
    expect(filterRules(rules, { categoryId: "1", search: "adultos" })).toEqual([]);
  });
});
