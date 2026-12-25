import BreadcrumbItem from "@common/BreadcrumbItem";
import Link from "next/link";
import { useState } from "react";
import { Alert, Button, Card, Col, Form, Row, Table } from "react-bootstrap";

import { getBrands } from "../../../api/services/brandService";
import { getCatalogProducts, getCatalogServices } from "../../../api/services/catalogService";
import {
  getOperationalRules,
  updateOperationalRule,
} from "../../../api/services/operationalRulesService";
import { ListToolbar } from "../../catalog/components/ListToolbar";
import { useCatalogList } from "../../catalog/useCatalogList";
import { useListFilters } from "../../catalog/useListFilters";
import { filterRules, groupByCategory } from "../components/groupRules";
import { RuleTexts } from "../components/RuleTexts";
import { SentLinksNotice } from "../components/SentLinksNotice";
import type { OperationalRule } from "../types";

export const OperationalRulesPage = () => {
  const { items, error, setError, reload } = useCatalogList(
    getOperationalRules,
    "No se pudieron cargar las reglas."
  );
  const brands = useCatalogList(getBrands, "No se pudieron cargar las marcas.");
  const services = useCatalogList(getCatalogServices, "No se pudieron cargar los servicios.");
  const products = useCatalogList(getCatalogProducts, "No se pudieron cargar los productos.");
  const [filters, setFilters] = useListFilters("operational-rules", {
    categoryId: "",
    search: "",
  });

  const [toggled, setToggled] = useState(false);

  const scope = (rule: OperationalRule) =>
    rule.modality === "global"
      ? "Global"
      : [
          ...(brands.items ?? []).filter((item) => rule.brandIds.includes(item.id)),
          ...(services.items ?? []).filter((item) => rule.serviceIds.includes(item.id)),
          ...(products.items ?? []).filter((item) => rule.productIds.includes(item.id)),
        ]
          .map((item) => item.name)
          .join(", ");

  const setActive = async (rule: OperationalRule, active: boolean) => {
    setError("");
    setToggled(false);
    try {
      await updateOperationalRule(rule.id, { active });
    } catch {
      setError("No se pudo cambiar el estado de la regla.");
      return;
    }
    setToggled(true);
    await reload();
  };

  const visible = filterRules(items ?? [], filters);
  const loadError = brands.error || services.error || products.error;

  return (
    <>
      <BreadcrumbItem mainTitle="Catálogo" subTitle="Reglas" />
      {(error || loadError) && <Alert variant="danger">{error || loadError}</Alert>}
      {toggled && <SentLinksNotice />}
      <Card>
        <Card.Body>
          <ListToolbar newHref="/operational-rules/nuevo" newLabel="Nueva regla" />
          {items?.length === 0 && <p>Aún no hay reglas.</p>}
          {(items ?? []).length > 0 && (
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group controlId="rule-filter-category">
                  <Form.Label>Filtrar por categoría</Form.Label>
                  <Form.Select
                    value={filters.categoryId}
                    onChange={(event) => setFilters({ ...filters, categoryId: event.target.value })}
                  >
                    <option value="">Todas las categorías</option>
                    {groupByCategory(items ?? [])
                      .filter((section) => section.categoryId !== null)
                      .map((section) => (
                        <option key={section.key} value={section.categoryId ?? ""}>
                          {section.name}
                        </option>
                      ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group controlId="rule-filter-search">
                  <Form.Label>Buscar por título</Form.Label>
                  <Form.Control
                    type="search"
                    value={filters.search}
                    onChange={(event) => setFilters({ ...filters, search: event.target.value })}
                  />
                </Form.Group>
              </Col>
            </Row>
          )}
          {(items ?? []).length > 0 && visible.length === 0 && (
            <p>
              Ninguna regla coincide con los filtros.{" "}
              <Button
                variant="link"
                className="p-0 align-baseline"
                onClick={() => setFilters({ categoryId: "", search: "" })}
              >
                Limpiar filtros
              </Button>
            </p>
          )}
          {groupByCategory(visible).map((section) => (
            <div key={section.key} role="region" aria-label={section.name} className="mb-3">
              <h3 className="fs-5">{section.name}</h3>
              <Table responsive>
                <tbody>
                  {section.rules.map((rule) => (
                    <tr key={rule.id}>
                      <td className="text-wrap">
                        <div className="fw-semibold">
                          {rule.title}
                          {!rule.active && " (desactivada)"}
                        </div>
                        <RuleTexts {...rule} />
                        <small className="text-muted">{scope(rule)}</small>
                      </td>
                      <td className="text-end">
                        <Link className="btn btn-link btn-sm" href={`/operational-rules/${rule.id}`}>
                          Editar
                        </Link>
                        <Button
                          size="sm"
                          variant="link"
                          onClick={() => setActive(rule, !rule.active)}
                        >
                          {rule.active ? "Desactivar" : "Reactivar"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          ))}
        </Card.Body>
      </Card>
    </>
  );
};
