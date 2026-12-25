import BreadcrumbItem from "@common/BreadcrumbItem";
import Link from "next/link";
import { Alert, Button, Card, Table } from "react-bootstrap";

import {
  getOperationalRules,
  getRuleGroups,
  updateRuleGroup,
} from "../../../api/services/operationalRulesService";
import { ListEmptyText, ListToolbar } from "../../catalog/components/ListToolbar";
import { useCatalogList } from "../../catalog/useCatalogList";
import { useListFilters } from "../../catalog/useListFilters";
import { matchesSearch } from "../../catalog/utils";
import type { RuleGroup } from "../types";

export const RuleGroupsPage = () => {
  const { items, error, setError, reload } = useCatalogList(
    getRuleGroups,
    "No se pudieron cargar los grupos."
  );
  const rules = useCatalogList(getOperationalRules, "No se pudieron cargar las reglas.");
  const [filters, setFilters] = useListFilters("rule-groups", { search: "" });

  const titles = new Map((rules.items ?? []).map((rule) => [rule.id, rule.title]));

  const setActive = async (group: RuleGroup, active: boolean) => {
    setError("");
    try {
      await updateRuleGroup(group.id, { active });
    } catch {
      setError("No se pudo guardar el grupo.");
      return;
    }
    await reload();
  };

  const visible = (items ?? []).filter((item) => matchesSearch(item.name, filters.search));

  return (
    <>
      <BreadcrumbItem mainTitle="Catálogo" subTitle="Grupos de reglas" />
      {(error || rules.error) && <Alert variant="danger">{error || rules.error}</Alert>}
      <Card>
        <Card.Body>
          <ListToolbar
            newHref="/rule-groups/nuevo"
            newLabel="Nuevo grupo"
            search={{
              label: "Buscar grupo",
              value: filters.search,
              onChange: (search) => setFilters({ search }),
            }}
          />
          <ListEmptyText
            total={items?.length}
            visible={visible.length}
            emptyText="Aún no hay grupos."
          />
          <Table responsive>
            <tbody>
              {visible.map((group) => (
                <tr key={group.id}>
                  <td className="text-wrap">
                    <div className="fw-semibold" id={`group-name-${group.id}`}>
                      {group.name}
                      {!group.active && " (desactivado)"}
                    </div>
                    <div className="text-muted">
                      {group.ruleIds.map((id) => titles.get(id)).join(", ")}
                    </div>
                  </td>
                  <td className="text-end">
                    <Link className="btn btn-link btn-sm" href={`/rule-groups/${group.id}`}>
                      Editar
                    </Link>
                    <Link
                      className="btn btn-link btn-sm"
                      aria-describedby={`group-name-${group.id}`}
                      href={`/rule-groups/${group.id}#reglas`}
                    >
                      Agregar reglas
                    </Link>
                    <Button
                      size="sm"
                      variant="link"
                      onClick={() => setActive(group, !group.active)}
                    >
                      {group.active ? "Desactivar" : "Reactivar"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card.Body>
      </Card>
    </>
  );
};
