export const NO_CATEGORY = "Sin categoría";

interface Categorized {
  title: string;
  category?: { id: number; name: string; sortOrder: number } | null;
}

export interface RuleSection<T> {
  key: string;
  categoryId: number | null;
  name: string;
  sortOrder: number;
  rules: T[];
}

export interface RuleFilters {
  categoryId: string;
  search: string;
}

const collator = new Intl.Collator("es", { sensitivity: "base" });

export const normalizeText = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

export const filterRules = <T extends Categorized>(rules: T[], { categoryId, search }: RuleFilters) => {
  const term = normalizeText(search);
  return rules.filter(
    (rule) =>
      (!categoryId || String(rule.category?.id ?? "") === categoryId) &&
      normalizeText(rule.title).includes(term)
  );
};

export const groupByCategory = <T extends Categorized>(rules: T[]): RuleSection<T>[] => {
  const sections = new Map<string, RuleSection<T>>();
  rules.forEach((rule) => {
    const key = rule.category ? String(rule.category.id) : "none";
    const section = sections.get(key) ?? {
      key,
      categoryId: rule.category?.id ?? null,
      name: rule.category?.name ?? NO_CATEGORY,
      sortOrder: rule.category?.sortOrder ?? Infinity,
      rules: [],
    };
    section.rules.push(rule);
    sections.set(key, section);
  });
  return Array.from(sections.values())
    .map((section) => ({
      ...section,
      rules: [...section.rules].sort((a, b) => collator.compare(a.title, b.title)),
    }))
    .sort((a, b) => {
      if (a.categoryId === null) return 1;
      if (b.categoryId === null) return -1;
      return a.sortOrder - b.sortOrder || a.categoryId - b.categoryId;
    });
};
