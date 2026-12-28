import type { OperationalRule, RuleCategory, RuleGroup } from "./types";

export const category: RuleCategory = { id: 1, name: "Seguridad", active: true, sortOrder: 1 };

export const rule = (id: number, title: string, extra: Partial<OperationalRule> = {}): OperationalRule => ({
  id,
  title,
  content: `${title} contenido`,
  example: null,
  summary: null,
  modality: "specific",
  active: true,
  category,
  brandIds: [],
  serviceIds: [],
  productIds: [1],
  ...extra,
});

export const adults = rule(1, "Entrega a adultos");
export const space = rule(2, "Espacio techado", { productIds: [2] });
export const respect = rule(3, "Trato respetuoso", { modality: "global", productIds: [] });

export const group: RuleGroup = { id: 4, name: "Barras", active: true, ruleIds: [1, 2, 3] };
