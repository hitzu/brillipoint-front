import type { ContractPackages } from "../../../interfaces";

/**
 * Deliverables are frozen at contracting time; the catalog is only a fallback
 * for contracts created before that existed.
 */
export const getPackageProductNames = (item: ContractPackages): string[] =>
  item.deliverables?.length
    ? item.deliverables.map(({ name }) => name)
    : (item.package?.packageProducts ?? [])
        .map((entry) => entry.product?.name)
        .filter((name): name is string => Boolean(name));
