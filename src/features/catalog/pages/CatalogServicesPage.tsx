import BreadcrumbItem from "@common/BreadcrumbItem";
import Link from "next/link";
import { Alert, Badge, Button, Card, Table } from "react-bootstrap";

import {
  getCatalogServices,
  updateCatalogService,
} from "../../../api/services/catalogService";
import { ListEmptyText, ListToolbar } from "../components/ListToolbar";
import type { CatalogService, UnavailableReason } from "../types";
import { useCatalogList } from "../useCatalogList";
import { useListFilters } from "../useListFilters";
import { formatPrice, matchesSearch } from "../utils";

const REASONS: Record<UnavailableReason, string> = {
  SERVICE_INACTIVE: "desactivado",
  INACTIVE_PRODUCT: "incluye un producto desactivado",
};

export const CatalogServicesPage = () => {
  const { items, error, setError, reload } = useCatalogList(
    getCatalogServices,
    "No se pudieron cargar los servicios."
  );
  const [filters, setFilters] = useListFilters("catalog-services", { search: "" });

  const setActive = async (service: CatalogService, active: boolean) => {
    setError("");
    try {
      await updateCatalogService(service.id, { active });
    } catch {
      setError("No se pudo cambiar el estado del servicio.");
      return;
    }
    await reload();
  };

  const visible = (items ?? []).filter((item) => matchesSearch(item.name, filters.search));

  return (
    <>
      <BreadcrumbItem mainTitle="Catálogo" subTitle="Servicios" />
      {error && <Alert variant="danger">{error}</Alert>}
      <Card>
        <Card.Body>
          <ListToolbar
            newHref="/catalog-services/nuevo"
            newLabel="Nuevo servicio"
            search={{
              label: "Buscar servicio",
              value: filters.search,
              onChange: (search) => setFilters({ search }),
            }}
          />
          <ListEmptyText
            total={items?.length}
            visible={visible.length}
            emptyText="Aún no hay servicios."
          />
          <Table responsive>
            <thead>
              <tr>
                <th>Servicio</th>
                <th>Qué incluye</th>
                <th>Precio sugerido</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((service) => (
                <tr key={service.id}>
                  <td className="text-wrap">
                    <div className="fw-semibold">{service.name}</div>
                    <div className="text-muted">{service.description}</div>
                  </td>
                  <td className="text-wrap">
                    <ul className="mb-0 ps-3">
                      {service.components.map((component) => (
                        <li key={component.id}>
                          {component.product
                            ? `${component.quantity} × ${component.product.name}${
                                component.product.active ? "" : " (desactivado)"
                              }`
                            : component.text}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td>{formatPrice(service.suggestedPrice)}</td>
                  <td className="text-wrap">
                    <Badge
                      bg={service.availableForSale ? "success" : "secondary"}
                      className="text-wrap"
                    >
                      {service.availableForSale
                        ? "Disponible"
                        : `No disponible: ${service.unavailableReasons
                            .map((reason) => REASONS[reason])
                            .join(" y ")}`}
                    </Badge>
                  </td>
                  <td>
                    <Link className="btn btn-link btn-sm" href={`/catalog-services/${service.id}`}>
                      Editar
                    </Link>
                    <Button
                      size="sm"
                      variant="link"
                      onClick={() => setActive(service, !service.active)}
                    >
                      {service.active ? "Desactivar" : "Reactivar"}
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
