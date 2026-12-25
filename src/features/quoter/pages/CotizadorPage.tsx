import BreadcrumbItem from "@common/BreadcrumbItem";
import { useEffect, useState } from "react";
import { Alert, Button, Spinner } from "react-bootstrap";

import {
  getCatalogProducts,
  getCatalogServices,
} from "../../../api/services/catalogService";
import { getQuote } from "../../../api/services/quoterService";
import type { CatalogProduct, CatalogService } from "../../catalog/types";
import type { SavedQuote } from "../types";
import { QuoteBuilder } from "../components/QuoteBuilder";

interface Catalog {
  products: CatalogProduct[];
  services: CatalogService[];
  quote?: SavedQuote;
}

interface Props {
  quoteId?: number;
  /** Builds and manages templates instead of quoting. */
  authoring?: boolean;
  onCreated?: (id: number) => void;
}

export const CotizadorPage = ({ quoteId, authoring, onCreated }: Props) => {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [failed, setFailed] = useState(false);

  const load = async () => {
    setFailed(false);
    try {
      const [products, services, quote] = await Promise.all([
        getCatalogProducts(),
        getCatalogServices(),
        quoteId === undefined ? undefined : getQuote(quoteId),
      ]);
      setCatalog({ products, services, quote });
    } catch {
      setFailed(true);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <>
      <BreadcrumbItem
        mainTitle="Cotizador"
        subTitle={
          authoring
            ? "Plantillas"
            : quoteId === undefined
              ? "Nueva cotización"
              : "Editar cotización"
        }
      />
      {failed && (
        <Alert variant="danger">
          <span className="me-2">
            {quoteId === undefined
              ? "No pudimos cargar el catálogo."
              : "No pudimos cargar la cotización."}
          </span>
          <Button size="sm" variant="outline-danger" onClick={load}>
            Reintentar
          </Button>
        </Alert>
      )}
      {!catalog && !failed && <Spinner animation="border" role="status" />}
      {catalog && (
        <QuoteBuilder
          {...catalog}
          authoring={authoring}
          onCreated={onCreated}
        />
      )}
    </>
  );
};
