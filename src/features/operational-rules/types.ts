export interface RuleCategory {
  id: number;
  name: string;
  active: boolean;
  sortOrder: number;
}

export type RuleModality = "global" | "specific";

export interface RulePayload {
  title: string;
  content: string;
  example: string | null;
  summary: string | null;
  categoryId: number;
  modality: RuleModality;
  brandIds: number[];
  serviceIds: number[];
  productIds: number[];
}

export interface OperationalRule extends Omit<RulePayload, "categoryId"> {
  id: number;
  active: boolean;
  category: RuleCategory;
}

export interface RuleGroupPayload {
  name: string;
  ruleIds: number[];
}

export interface RuleGroup extends RuleGroupPayload {
  id: number;
  active: boolean;
}

/** A rule as the client reads it. */
export interface PublicRule {
  number: number;
  title: string;
  content: string;
  example: string | null;
  summary: string | null;
}
