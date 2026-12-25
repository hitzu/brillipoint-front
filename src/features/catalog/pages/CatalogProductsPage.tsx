import BreadcrumbItem from "@common/BreadcrumbItem";
import Link from "next/link";
import { Alert, Badge, Button, Card, Table } from "react-bootstrap";

import {
  getCatalogProducts,
  updateCatalogProduct,
} from "../../../api/services/catalogService";
import { ListEmptyText, ListToolbar } from "../components/ListToolbar";
import type { CatalogProduct } from "../types";
import { useCatalogList } from "../useCatalogList";
import { useListFilters } from "../useListFilters";
import { formatPrice, matchesSearch } from "../utils";

export const CatalogProductsPage = () => {
  const { items, error, setError, reload } = useCatalogList(
    getCatalogProducts,
    "No se pudieron cargar los productos."
  );
  const [filters, setFilters] = useListFilters("catalog-products", { search: "" });

  const setActive = async (product: CatalogProduct, active: boolean) => {
    setError("");
    try {
      await updateCatalogProduct(product.id, { active });
    } catch {
      setError("No se pudo cambiar el estado del producto.");
      return;
    }
    await reload();
  };

  const visible = (items ?? []).filter((item) => matchesSearch(item.name, filters.search));

  return (
    <>
      <BreadcrumbItem mainTitle="Catálogo" subTitle="Productos" />
      {error && <Alert variant="danger">{error}</Alert>}
      <Card>
        <Card.Body>
          <ListToolbar
            newHref="/catalog-products/nuevo"
            newLabel="Nuevo producto"
            search={{
              label: "Buscar producto",
              value: filters.search,
              onChange: (search) => setFilters({ search }),
            }}
          />
          <ListEmptyText
            total={items?.length}
            visible={visible.length}
            emptyText="Aún no hay productos."
          />
          <Table responsive>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Precio sugerido</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((product) => (
                <tr key={product.id}>
                  <td className="text-wrap">
                    <div className="fw-semibold">{product.name}</div>
                    <div className="text-muted">{product.description}</div>
                  </td>
                  <td>{formatPrice(product.suggestedPrice)}</td>
                  <td>
                    <Badge bg={product.active ? "success" : "secondary"}>
                      {product.active ? "Disponible" : "Desactivado"}
                    </Badge>
                  </td>
                  <td>
                    <Link className="btn btn-link btn-sm" href={`/catalog-products/${product.id}`}>
                      Editar
                    </Link>
                    <Button
                      size="sm"
                      variant="link"
                      onClick={() => setActive(product, !product.active)}
                    >
                      {product.active ? "Desactivar" : "Reactivar"}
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
