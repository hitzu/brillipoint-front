import BreadcrumbItem from "@common/BreadcrumbItem";
import Link from "next/link";
import { Alert, Badge, Button, Card, Table } from "react-bootstrap";

import {
  getQuotePromotions,
  updateQuotePromotion,
} from "../../../api/services/quoterService";
import { ListEmptyText, ListToolbar } from "../../catalog/components/ListToolbar";
import { useCatalogList } from "../../catalog/useCatalogList";
import { useListFilters } from "../../catalog/useListFilters";
import { matchesSearch } from "../../catalog/utils";
import { benefitText } from "../promotionText";
import { blockedReason } from "../quoteModel";
import type { QuoterPromotion } from "../types";

export const PromotionsPage = () => {
  const { items, error, setError, reload } = useCatalogList(
    getQuotePromotions,
    "No se pudieron cargar las promociones."
  );
  const [filters, setFilters] = useListFilters("quoter-promotions", { search: "" });

  const setActive = async (promotion: QuoterPromotion, active: boolean) => {
    setError("");
    try {
      await updateQuotePromotion(promotion.id, { active });
    } catch {
      setError("No se pudo cambiar el estado de la promoción.");
      return;
    }
    await reload();
  };

  const visible = (items ?? []).filter((item) => matchesSearch(item.name, filters.search));

  return (
    <>
      <BreadcrumbItem mainTitle="Cotizador" subTitle="Promociones" />
      {error && <Alert variant="danger">{error}</Alert>}
      <Card>
        <Card.Body>
          <ListToolbar
            newHref="/cotizador/promociones/nuevo"
            newLabel="Nueva promoción"
            search={{
              label: "Buscar promoción",
              value: filters.search,
              onChange: (search) => setFilters({ search }),
            }}
          />
          <ListEmptyText
            total={items?.length}
            visible={visible.length}
            emptyText="Aún no hay promociones."
          />
          <Table responsive>
            <thead>
              <tr>
                <th>Promoción</th>
                <th>Beneficio</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((promotion) => (
                <tr key={promotion.id}>
                  <td className="fw-semibold text-wrap">{promotion.name}</td>
                  <td className="text-wrap">
                    <div>{benefitText(promotion)}</div>
                    <div className="small text-danger">
                      {blockedReason(promotion.unavailableReasons)}
                    </div>
                  </td>
                  <td>
                    <Badge bg={promotion.active ? "success" : "secondary"}>
                      {promotion.active ? "Activa" : "Desactivada"}
                    </Badge>
                  </td>
                  <td>
                    <Link
                      className="btn btn-link btn-sm"
                      aria-label={`Editar ${promotion.name}`}
                      href={`/cotizador/promociones/${promotion.id}`}
                    >
                      Editar
                    </Link>
                    <Button
                      size="sm"
                      variant="link"
                      aria-label={`${
                        promotion.active ? "Desactivar" : "Reactivar"
                      } ${promotion.name}`}
                      onClick={() =>
                        setActive(promotion, !promotion.active)
                      }
                    >
                      {promotion.active ? "Desactivar" : "Reactivar"}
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
