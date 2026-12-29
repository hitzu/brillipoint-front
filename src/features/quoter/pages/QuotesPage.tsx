import BreadcrumbItem from "@common/BreadcrumbItem";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Form,
  Spinner,
  Table,
} from "react-bootstrap";

import { getQuotes } from "../../../api/services/quoterService";
import { formatPrice } from "../../catalog/utils";
import {
  FOLLOW_UP_REASON_LABELS,
  LEAD_SOURCE_LABELS,
  NO_LEAD_SOURCE,
} from "../leadTracking";
import {
  formatDay,
  formatMoment,
  isExpired,
  publicQuotePath,
  quoteStatus,
} from "../quoteStatus";
import type { QuoteSummaryData } from "../types";
import { useCopyQuoteLink } from "../useCopyQuoteLink";

const DEBOUNCE_MS = 250;

export const QuotesPage = () => {
  const [search, setSearch] = useState("");
  const [quotes, setQuotes] = useState<QuoteSummaryData[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [showExpired, setShowExpired] = useState(false);
  const { message, copy } = useCopyQuoteLink();

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(
      async () => {
        try {
          const found = await getQuotes(search.trim());
          if (cancelled) return;
          setQuotes(found);
          setFailed(false);
        } catch {
          if (!cancelled) setFailed(true);
        }
      },
      search ? DEBOUNCE_MS : 0
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, attempt]);

  // A search always finds the customer, whatever the state of their quote.
  const searching = !!search.trim();
  const hidden =
    quotes && !showExpired && !searching ? quotes.filter(isExpired) : [];
  const visible = quotes?.filter((quote) => !hidden.includes(quote));

  return (
    <>
      <BreadcrumbItem mainTitle="Cotizador" subTitle="Cotizaciones" />
      <Card>
        <Card.Body>
          <Form.Control
            className="mb-3"
            type="search"
            aria-label="Buscar por nombre del cliente"
            placeholder="Buscar por nombre del cliente"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {failed && (
            <Alert variant="danger">
              <span className="me-2">No pudimos cargar las cotizaciones.</span>
              <Button
                size="sm"
                variant="outline-danger"
                onClick={() => setAttempt(attempt + 1)}
              >
                Reintentar
              </Button>
            </Alert>
          )}
          {!quotes && !failed && <Spinner animation="border" role="status" />}
          <Form.Check
            className="mb-3"
            type="checkbox"
            id="show-expired"
            label="Mostrar vencidas"
            checked={showExpired}
            onChange={(event) => setShowExpired(event.target.checked)}
          />
          <div role="status" className="small mb-2">
            {message}
          </div>
          {quotes && !quotes.length && (
            <p className="text-muted">No hay cotizaciones.</p>
          )}
          {!!quotes?.length && !visible?.length && (
            <p className="text-muted">
              No hay cotizaciones vigentes. Hay {hidden.length}{" "}
              {hidden.length === 1
                ? "cotización vencida oculta"
                : "cotizaciones vencidas ocultas"}
              .
            </p>
          )}
          {!!visible?.length && (
            <Table responsive hover>
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Marca</th>
                  <th>Evento</th>
                  <th>Total</th>
                  <th className="text-wrap">Válida hasta</th>
                  <th>Estado</th>
                  <th>Origen</th>
                  <th className="text-wrap">Último seguimiento</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((quote) => {
                  const { label, variant } = quoteStatus(quote);
                  return (
                    // The theme keeps cells on one line; the long ones wrap so
                    // the actions stay in view on a laptop.
                    <tr key={quote.id}>
                      <td className="text-wrap">
                        <a
                          href={publicQuotePath(quote.token)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {quote.customerName}
                        </a>
                      </td>
                      <td>{quote.brand.name}</td>
                      <td className="text-wrap">
                        {quote.eventDate ? formatDay(quote.eventDate) : "—"}
                      </td>
                      <td>{formatPrice(quote.total)}</td>
                      <td className="text-wrap">
                        {formatDay(quote.validUntil)}
                      </td>
                      <td>
                        <Badge bg={variant}>{label}</Badge>
                      </td>
                      <td>
                        {quote.leadSource
                          ? LEAD_SOURCE_LABELS[quote.leadSource]
                          : NO_LEAD_SOURCE}
                      </td>
                      <td className="text-wrap">
                        {quote.lastFollowUp ? (
                          <>
                            <div>
                              {
                                FOLLOW_UP_REASON_LABELS[
                                  quote.lastFollowUp.reason
                                ]
                              }
                            </div>
                            <div className="small text-muted">
                              {formatMoment(quote.lastFollowUp.createdAt)}
                            </div>
                          </>
                        ) : (
                          "Sin seguimiento"
                        )}
                      </td>
                      <td className="text-nowrap">
                        <Link
                          className="d-block"
                          href={`/cotizador/${quote.id}`}
                        >
                          Editar
                        </Link>
                        <Button
                          className="p-0"
                          size="sm"
                          variant="link"
                          onClick={() => copy(quote.token)}
                        >
                          Copiar enlace
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>
    </>
  );
};
