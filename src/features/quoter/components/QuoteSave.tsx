import { useEffect, useState } from "react";
import { Button, Card, Col, Form, Row } from "react-bootstrap";

import { getBrands } from "../../../api/services/brandService";
import { createQuote, updateQuote } from "../../../api/services/quoterService";
import type {
  ContractTransportStatus,
  GetBrandsResponse,
} from "../../../interfaces";
import { TRANSPORT_STATUS_LABELS } from "../../contracts/components/PaymentsSection/TransportSection";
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
import { LEAD_SOURCE_LABELS, NO_LEAD_SOURCE } from "../leadTracking";
import { expiryDay, formatDay } from "../quoteStatus";
import type { LeadSource, SavedQuote } from "../types";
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
const isValidAmount = (amount: string) =>
  /^\d{0,9}(\.\d{1,2})?$/.test(amount) && Number(amount) > 0;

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
    leadSource: (quote?.leadSource ?? "") as LeadSource | "",
    eventDate: quote?.eventDate ?? "",
    startTime: quote?.startTime ?? "",
    endTime: quote?.endTime ?? "",
    transportStatus: (quote?.transportStatus ??
      "pending_quote") as ContractTransportStatus,
    transportAmount: String(quote?.transportAmount ?? ""),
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
  const isTransportQuoted = client.transportStatus === "quoted";

  const errors = {
    brandId: client.brandId ? "" : "Elige la marca.",
    customerName: name ? "" : "Escribe el nombre del cliente.",
    customerPhone: isValidPhoneLength(client.customerPhone)
      ? ""
      : "El teléfono debe tener 10 dígitos.",
    customerEmail: isValidEmailFormat(client.customerEmail)
      ? ""
      : "Escribe un correo válido, por ejemplo nombre@correo.com.",
    leadSource:
      quote || client.leadSource ? "" : "Elige de dónde llegó el cliente.",
    transportAmount:
      !isTransportQuoted || isValidAmount(client.transportAmount)
        ? ""
        : "Escribe un monto mayor que cero, con máximo dos decimales.",
  };
  const shown = (key: keyof typeof client) =>
    tried && key in errors ? errors[key as keyof typeof errors] : "";

  /** First field to correct, in the order they are shown. */
  const firstWrong = () => {
    const { transportAmount, ...contact } = errors;
    const wrong = (Object.keys(contact) as (keyof typeof contact)[]).find(
      (key) => contact[key]
    );
    if (wrong) return wrong;
    if (badSchedule)
      return (["eventDate", "startTime", "endTime"] as const).find(
        (key) => !client[key]
      );
    if (badDays) return "days";
    return transportAmount ? "transportAmount" : undefined;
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
        transportStatus: client.transportStatus,
        transportAmount: isTransportQuoted
          ? Number(client.transportAmount)
          : null,
        discounts: discounts.map(toQuoteDiscount),
        items: toQuoteItems(lines),
      };
      const { leadSource } = client;
      const result = quote
        ? await updateQuote(quote.id, {
            ...payload,
            ...(leadSource && { leadSource }),
          })
        : await createQuote({
            ...payload,
            leadSource: leadSource as LeadSource,
            days: Number(days),
          });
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
            min={type === "number" ? 0 : undefined}
            step={type === "number" ? "any" : undefined}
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

  const select = (
    key: "brandId" | "leadSource" | "transportStatus",
    label: string,
    empty: string | null,
    options: [value: string, text: string][]
  ) => {
    const error = shown(key);
    const errorId = `quote-${key}-error`;
    return (
      <Form.Group controlId={`quote-${key}`}>
        <Form.Label>{label}</Form.Label>
        <Form.Select
          value={client[key]}
          isInvalid={!!error}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) =>
            setClient({ ...client, [key]: event.target.value })
          }
        >
          {empty && <option value="">{empty}</option>}
          {options.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </Form.Select>
        {error && (
          <Form.Text id={errorId} className="text-danger">
            {error}
          </Form.Text>
        )}
      </Form.Group>
    );
  };

  // A stored source can be corrected but not taken away.
  const noSource = quote ? NO_LEAD_SOURCE : "Elige el origen";

  return (
    <Card role="region" aria-label="Datos de la cotización" className="mt-3">
      <Card.Body>
        <h5>Datos de la cotización</h5>
        <Row className="g-2 mb-3">
          <Col sm={6}>
            {select(
              "brandId",
              "Marca",
              "Elige la marca",
              brands.map(({ id, name: brand }) => [String(id), brand])
            )}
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
          <Col xs={12}>
            {select(
              "leadSource",
              "¿De dónde llegó?",
              quote?.leadSource ? null : noSource,
              Object.entries(LEAD_SOURCE_LABELS)
            )}
          </Col>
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
        <h6>Traslado</h6>
        <Row className="g-2 mb-3">
          <Col sm={6}>
            {select(
              "transportStatus",
              "Estado del traslado",
              null,
              Object.entries(TRANSPORT_STATUS_LABELS)
            )}
          </Col>
          {isTransportQuoted &&
            field("transportAmount", "Monto aproximado (MXN)", "number")}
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
