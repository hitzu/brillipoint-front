import { useEffect, useState } from "react";
import { Button, Card, Col, Form, Row } from "react-bootstrap";

import { getBrands } from "../../../api/services/brandService";
import { createQuote, updateQuote } from "../../../api/services/quoterService";
import type { GetBrandsResponse } from "../../../interfaces";
import {
  DraftAdjustment,
  DraftLine,
  toQuoteDiscount,
  toQuoteItems,
} from "../quoteModel";
import {
  isValidEmailFormat,
  isValidPhoneLength,
  limitPhoneInput,
  sanitizePhoneInput,
} from "../../expo-bebe/utils/contactValidation";
import { expiryDay, formatDay } from "../quoteStatus";
import type { SavedQuote } from "../types";
import { QuoteLink } from "./QuoteLink";

interface Props {
  quote: SavedQuote | undefined;
  lines: DraftLine[];
  discounts: DraftAdjustment[];
  /** Why the sale on screen cannot be saved yet; empty when it can. */
  problem: string;
  onSaved: (quote: SavedQuote) => void;
}

export const DEFAULT_DAYS = "5";
export const isValidDays = (days: string) =>
  /^\d+$/.test(days) && Number(days) <= 365;
export const INVALID_DAYS = "Escribe de 0 a 365 días.";

export const QuoteSave = ({
  quote,
  lines,
  discounts,
  problem,
  onSaved,
}: Props) => {
  const [brands, setBrands] = useState<GetBrandsResponse[]>([]);
  const [brandsFailed, setBrandsFailed] = useState(false);
  const [client, setClient] = useState({
    brandId: quote ? String(quote.brandId) : "",
    customerName: quote?.customerName ?? "",
    customerPhone: quote?.customerPhone ?? "",
    customerEmail: quote?.customerEmail ?? "",
    eventDate: quote?.eventDate ?? "",
    startTime: quote?.startTime ?? "",
    endTime: quote?.endTime ?? "",
  });
  const [days, setDays] = useState(DEFAULT_DAYS);
  const [saving, setSaving] = useState(false);
  const [outcome, setOutcome] = useState<"saved" | "failed" | null>(null);
  const [created, setCreated] = useState<SavedQuote | null>(null);
  // Errors appear on the first try to save and follow the field after that.
  const [tried, setTried] = useState(false);

  const loadBrands = async () => {
    setBrandsFailed(false);
    try {
      setBrands(await getBrands());
    } catch {
      setBrandsFailed(true);
    }
  };

  useEffect(() => {
    loadBrands();
  }, []);

  const name = client.customerName.trim();
  const badSchedule =
    !!(client.startTime || client.endTime) &&
    !(client.eventDate && client.startTime && client.endTime);
  const badDays = !quote && !isValidDays(days);

  const errors = {
    brandId: client.brandId ? "" : "Elige la marca.",
    customerName: name ? "" : "Escribe el nombre del cliente.",
    customerPhone: isValidPhoneLength(client.customerPhone)
      ? ""
      : "El teléfono debe tener 10 dígitos.",
    customerEmail: isValidEmailFormat(client.customerEmail)
      ? ""
      : "Escribe un correo válido, por ejemplo nombre@correo.com.",
  };
  const shown = (key: keyof typeof client) =>
    tried && key in errors ? errors[key as keyof typeof errors] : "";

  /** First field to correct, in the order they are shown. */
  const firstWrong = () => {
    const wrong = (Object.keys(errors) as (keyof typeof errors)[]).find(
      (key) => errors[key]
    );
    if (wrong) return wrong;
    if (badSchedule)
      return (["eventDate", "startTime", "endTime"] as const).find(
        (key) => !client[key]
      );
    return badDays ? "days" : undefined;
  };

  const save = async () => {
    const wrong = firstWrong();
    if (wrong || problem) {
      setTried(true);
      if (wrong) document.getElementById(`quote-${wrong}`)?.focus();
      return;
    }
    setTried(false);
    setSaving(true);
    setOutcome(null);
    try {
      const payload = {
        brandId: Number(client.brandId),
        customerName: name,
        customerPhone: sanitizePhoneInput(client.customerPhone) || null,
        customerEmail: client.customerEmail.trim() || null,
        eventDate: client.eventDate || null,
        startTime: client.startTime || null,
        endTime: client.endTime || null,
        discounts: discounts.map(toQuoteDiscount),
        items: toQuoteItems(lines),
      };
      const result = quote
        ? await updateQuote(quote.id, payload)
        : await createQuote({ ...payload, days: Number(days) });
      if (!quote) setCreated(result);
      onSaved(result);
      setOutcome("saved");
    } catch {
      setOutcome("failed");
    } finally {
      setSaving(false);
    }
  };

  const field = (
    key: keyof typeof client,
    label: string,
    type = "text",
    width = 6
  ) => {
    const error = shown(key);
    const errorId = `quote-${key}-error`;
    return (
      <Col sm={width}>
        <Form.Group controlId={`quote-${key}`}>
          <Form.Label>{label}</Form.Label>
          <Form.Control
            type={type}
            inputMode={key === "customerPhone" ? "numeric" : undefined}
            value={client[key]}
            isInvalid={!!error}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            onChange={(event) =>
              setClient({
                ...client,
                [key]:
                  key === "customerPhone"
                    ? limitPhoneInput(event.target.value, client.customerPhone)
                    : event.target.value,
              })
            }
          />
          {error && (
            <Form.Text id={errorId} className="text-danger">
              {error}
            </Form.Text>
          )}
        </Form.Group>
      </Col>
    );
  };

  return (
    <Card role="region" aria-label="Datos de la cotización" className="mt-3">
      <Card.Body>
        <h5>Datos de la cotización</h5>
        <Row className="g-2 mb-3">
          <Col sm={6}>
            <Form.Group controlId="quote-brandId">
              <Form.Label>Marca</Form.Label>
              <Form.Select
                value={client.brandId}
                isInvalid={!!shown("brandId")}
                aria-invalid={shown("brandId") ? true : undefined}
                aria-describedby={
                  shown("brandId") ? "quote-brandId-error" : undefined
                }
                onChange={(event) =>
                  setClient({ ...client, brandId: event.target.value })
                }
              >
                <option value="">Elige la marca</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </Form.Select>
              {shown("brandId") && (
                <Form.Text id="quote-brandId-error" className="text-danger">
                  {shown("brandId")}
                </Form.Text>
              )}
            </Form.Group>
            {brandsFailed && (
              <div className="small text-danger" role="alert">
                No pudimos cargar las marcas.{" "}
                <Button variant="link" size="sm" onClick={loadBrands}>
                  Reintentar
                </Button>
              </div>
            )}
          </Col>
          {field("customerName", "Nombre del cliente")}
          {field("customerPhone", "Teléfono (opcional)", "tel")}
          {field("customerEmail", "Correo (opcional)", "email")}
          {field("eventDate", "Fecha del evento (opcional)", "date", 4)}
          {field("startTime", "Hora de inicio", "time", 4)}
          {field("endTime", "Hora de fin", "time", 4)}
          {!quote && (
            <Col sm={6}>
              <Form.Group controlId="quote-days">
                <Form.Label>Días de vigencia</Form.Label>
                <Form.Control
                  type="number"
                  min={0}
                  max={365}
                  isInvalid={badDays}
                  aria-describedby="quote-days-help"
                  value={days}
                  onChange={(event) => setDays(event.target.value)}
                />
                <Form.Text
                  id="quote-days-help"
                  className={badDays ? "text-danger" : undefined}
                >
                  {badDays
                    ? INVALID_DAYS
                    : `Vence el ${formatDay(expiryDay(Number(days)))}.`}
                </Form.Text>
              </Form.Group>
            </Col>
          )}
        </Row>
        {badSchedule && (
          <div className="small text-danger mb-2">
            El horario necesita fecha, inicio y fin.
          </div>
        )}
        {tried && problem && (
          <div className="small text-danger mb-2" role="alert">
            {problem}
          </div>
        )}
        <Button disabled={saving} onClick={save}>
          {quote ? "Guardar cambios" : "Guardar cotización"}
        </Button>
        {outcome === "saved" && quote && (
          <div className="small text-success mt-2" role="status">
            Cambios guardados.
          </div>
        )}
        {created && (
          <div
            className="mt-3"
            role="region"
            aria-label="Enlace para el cliente"
          >
            <p className="small text-success mb-1" role="status">
              Cotización guardada. Comparte este enlace con el cliente:
            </p>
            <QuoteLink token={created.token} />
          </div>
        )}
        {outcome === "failed" && (
          <div className="small text-danger mt-2" role="alert">
            No se pudo guardar la cotización.
          </div>
        )}
      </Card.Body>
    </Card>
  );
};
